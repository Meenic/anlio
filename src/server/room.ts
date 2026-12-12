import { type Connection, Server, type WSMessage } from "partyserver";
import {
  type ChatId,
  DEFAULT_SETTINGS,
  type Player,
  type QuestionMessage,
  REPLACED_CLOSE_CODE,
  type ResultsMessage,
  type RevealMessage,
  ROOM_FULL_CLOSE_CODE,
  ROOM_NOT_FOUND_CLOSE_CODE,
  type ServerMessage,
  type Settings,
} from "../shared/protocol";
import { questionsIn } from "./bank";
import { canChat } from "./chat";
import { answerPoints, canAnswer, type Game, pickQuestions, sortScores } from "./game";
import { cleanName, loadSettings, parseClientMessage } from "./messages";
import { dropAway, hostId, type Seat, type SeatRequest, takeSeat } from "./players";

// Stored on the WebSocket attachment, so it survives hibernation: the seat's public id.
type PlayerState = { id: string };

// The running game is stored under GAME_KEY. No game means the room is in the lobby.
const GAME_KEY = "game";
// The seats, in join order.
const SEATS_KEY = "players";
// The host's settings for the next game. None means the defaults.
const SETTINGS_KEY = "settings";
// Ids of the questions played since each level's round began, across all categories.
const PLAYED_KEY = "played";
// Set when the Worker hands out this room's code.
const CLAIMED_KEY = "claimed";
const REVEAL_TIME_MS = 4_000;
// How long an empty room waits before clearing.
const EMPTY_ROOM_MS = 120_000;

export class Room extends Server {
  static options = { hibernate: true };

  // Copy of the stored game, reloaded after hibernation.
  private game: Game | null = null;
  private seats: Seat[] = [];
  private settings: Settings = DEFAULT_SETTINGS;
  private claimed = false;
  // Seat id to when the room last sent its chat. Memory only, so hibernation clears it.
  private lastChat = new Map<string, number>();

  onStart() {
    this.game = this.ctx.storage.kv.get<Game>(GAME_KEY) ?? null;
    this.seats = this.ctx.storage.kv.get<Seat[]>(SEATS_KEY) ?? [];
    this.settings = loadSettings(this.ctx.storage.kv.get(SETTINGS_KEY));
    this.claimed = this.ctx.storage.kv.get(CLAIMED_KEY) === true;
  }

  // RPC from the Worker. False if the room is in use.
  // RPC skips onStart(), so this reads storage, not the fields.
  async claim(): Promise<boolean> {
    const kv = this.ctx.storage.kv;
    if (kv.get(CLAIMED_KEY) === true || (kv.get<Seat[]>(SEATS_KEY) ?? []).length > 0) {
      return false;
    }
    kv.put(CLAIMED_KEY, true);
    this.claimed = true;
    // Clears the room if nobody joins.
    await this.ctx.storage.setAlarm(Date.now() + EMPTY_ROOM_MS);
    return true;
  }

  async onMessage(connection: Connection<PlayerState>, message: WSMessage) {
    if (!this.inUse()) {
      connection.close(ROOM_NOT_FOUND_CLOSE_CODE, "Room not found");
      // PartyServer stored the room's name when it started.
      await this.ctx.storage.deleteAll();
      return;
    }
    const msg = parseClientMessage(message);
    if (!msg) {
      send(connection, { type: "error", code: "invalidMessage" });
      return;
    }

    switch (msg.type) {
      case "join": {
        const name = cleanName(msg.name);
        if (!name) {
          send(connection, { type: "error", code: "nicknameRequired" });
          return;
        }
        await this.join(connection, { token: msg.token, resume: msg.resume, name });
        return;
      }
      case "settings": {
        if (!this.isHost(connection)) {
          send(connection, { type: "error", code: "hostOnlySettings" });
          return;
        }
        const { count, timeLimit, category } = msg;
        if (!this.game) this.saveSettings({ count, timeLimit, category });
        return;
      }
      case "start": {
        if (!this.isHost(connection)) {
          send(connection, { type: "error", code: "hostOnlyStart" });
          return;
        }
        if (!this.game) await this.startGame();
        return;
      }
      case "answer": {
        if (connection.state) {
          await this.answer(connection.state.id, msg.questionIndex, msg.choice);
        }
        return;
      }
      case "playAgain": {
        if (!this.isHost(connection)) {
          send(connection, { type: "error", code: "hostOnlyPlayAgain" });
          return;
        }
        if (this.game?.phase === "results") {
          this.save(null);
          this.dropAwaySeats();
          this.broadcastState();
        }
        return;
      }
      case "chat": {
        const id = connection.state?.id;
        if (id) this.chat(id, msg.id);
        return;
      }
    }
  }

  // Not stored. Watchers and messages inside the gap are dropped.
  private chat(from: string, id: ChatId) {
    const now = Date.now();
    const watching = this.game && !this.game.players.some((p) => p.id === from);
    if (watching || !canChat(this.lastChat.get(from), now)) return;
    this.lastChat.set(from, now);
    this.broadcast(JSON.stringify({ type: "chat", from, id } satisfies ServerMessage));
  }

  // getConnections() only yields open sockets, so the closed one is already gone.
  // An empty room keeps its seats and game until the alarm clears it.
  async onClose() {
    const game = this.game;
    if (!this.inUse()) {
      await this.ctx.storage.deleteAll();
      return;
    }
    if (this.connectedIds().size === 0) {
      await this.ctx.storage.setAlarm(Date.now() + EMPTY_ROOM_MS);
    } else if (game?.phase === "question" && this.everyoneAnswered(game)) {
      await this.reveal(game);
    } else {
      this.broadcastState();
    }
  }

  async onAlarm() {
    if (this.connectedIds().size === 0) {
      await this.clear();
      return;
    }
    const game = this.game;
    if (!game || game.phase === "results") return;
    // Early or stale: the current phase hasn't ended yet.
    if (Date.now() < game.endsAt) {
      await this.ctx.storage.setAlarm(game.endsAt);
      return;
    }
    if (game.phase === "question") {
      await this.reveal(game);
    } else if (game.index + 1 < game.questions.length) {
      await this.ask(game, game.index + 1);
    } else {
      await this.enter(game, "results");
    }
  }

  // The seat for this token, with any other socket on it closed.
  // A join that needs a new seat in a full room is closed instead.
  private async join(connection: Connection<PlayerState>, request: SeatRequest) {
    // Unjoined first, so the checks below never count this socket.
    connection.setState(null);
    const connected = this.connectedIds();
    const taken = takeSeat(this.seats, request, connected, () => crypto.randomUUID());
    if (!taken) {
      connection.close(ROOM_FULL_CLOSE_CODE, "Room is full");
      return;
    }
    const { seats, seat, changed } = taken;
    if (changed) this.saveSeats(seats);
    for (const other of this.getConnections<PlayerState>()) {
      if (other.state?.id === seat.id) {
        other.close(REPLACED_CLOSE_CODE, "Playing in another tab");
      }
    }
    connection.setState({ id: seat.id });
    send(connection, { type: "welcome", id: seat.id });
    const game = this.game;
    if (game) catchUp(connection, game);
    // The room was empty, so its alarm is the clearing one: put the game's back.
    if (connected.size === 0 && game && game.phase !== "results") {
      await this.ctx.storage.setAlarm(game.endsAt);
    }
    this.broadcastState();
  }

  private async startGame() {
    this.dropAwaySeats();
    const { count, timeLimit, category } = this.settings;
    const played = this.ctx.storage.kv.get<string[]>(PLAYED_KEY) ?? [];
    const picked = pickQuestions(questionsIn(category), count, played);
    this.ctx.storage.kv.put(PLAYED_KEY, picked.played);
    await this.ask(
      {
        phase: "question",
        questions: picked.questions,
        timeLimit,
        index: 0,
        deadline: 0,
        endsAt: 0,
        players: this.players().map(({ id, name }) => ({ id, name, score: 0 })),
        answers: [],
      },
      0,
    );
  }

  private async ask(game: Game, index: number) {
    game.index = index;
    game.deadline = Date.now() + game.timeLimit;
    game.endsAt = game.deadline;
    game.answers = [];
    await this.enter(game, "question");
  }

  private async reveal(game: Game) {
    const points = pointsByPlayer(game);
    for (const player of game.players) player.score += points[player.id] ?? 0;
    game.endsAt = Date.now() + REVEAL_TIME_MS;
    await this.enter(game, "reveal");
  }

  // Saves the new phase, sends its message and the state, then sets the alarm.
  private async enter(game: Game, phase: Game["phase"]) {
    game.phase = phase;
    this.save(game);
    this.broadcast(JSON.stringify(phaseMessage(game)));
    this.broadcastState();
    if (phase !== "results") await this.ctx.storage.setAlarm(game.endsAt);
  }

  private async answer(id: string, index: number, choice: number) {
    const game = this.game;
    const now = Date.now();
    if (!game || !canAnswer(game, id, index, now)) return;
    game.answers.push({ id, choice, at: now });
    if (this.everyoneAnswered(game)) {
      await this.reveal(game);
    } else {
      this.save(game);
      this.broadcastState();
    }
  }

  // Every player in the game who is still connected has answered.
  private everyoneAnswered(game: Game): boolean {
    const connected = this.connectedIds();
    return game.players.every(
      (p) => !connected.has(p.id) || game.answers.some((a) => a.id === p.id),
    );
  }

  private save(game: Game | null) {
    this.game = game;
    if (game) this.ctx.storage.kv.put(GAME_KEY, game);
    else this.ctx.storage.kv.delete(GAME_KEY);
  }

  private saveSeats(seats: Seat[]) {
    this.seats = seats;
    this.ctx.storage.kv.put(SEATS_KEY, seats);
  }

  private saveSettings(settings: Settings) {
    const old = this.settings;
    if (
      settings.count === old.count &&
      settings.timeLimit === old.timeLimit &&
      settings.category === old.category
    ) {
      return;
    }
    this.settings = settings;
    this.ctx.storage.kv.put(SETTINGS_KEY, settings);
    this.broadcastState();
  }

  private dropAwaySeats() {
    const seats = dropAway(this.seats, this.connectedIds());
    if (seats.length !== this.seats.length) this.saveSeats(seats);
  }

  // With a compatibility date from 2026-02-24, deleteAll() also removes the alarm.
  private async clear() {
    this.game = null;
    this.seats = [];
    this.settings = DEFAULT_SETTINGS;
    this.claimed = false;
    this.lastChat.clear();
    await this.ctx.storage.deleteAll();
  }

  // Claimed by the Worker, or seated from before claims existed.
  private inUse(): boolean {
    return this.claimed || this.seats.length > 0;
  }

  // Seat ids with an open, joined connection.
  private connectedIds(): Set<string> {
    const ids = new Set<string>();
    for (const conn of this.getConnections<PlayerState>()) {
      if (conn.state) ids.add(conn.state.id);
    }
    return ids;
  }

  // Every seat in join order, away ones included.
  private players(): Player[] {
    const connected = this.connectedIds();
    const host = hostId(this.seats, connected);
    const game = this.game;
    return this.seats.map(({ id, name, colour }) => {
      const inGame = game?.players.find((g) => g.id === id);
      return {
        id,
        name,
        isHost: id === host,
        watching: !!game && !inGame,
        away: !connected.has(id),
        answered: game?.phase === "question" && game.answers.some((a) => a.id === id),
        score: inGame?.score ?? 0,
        colour,
      };
    });
  }

  private isHost(connection: Connection<PlayerState>): boolean {
    const id = connection.state?.id;
    return id !== undefined && id === hostId(this.seats, this.connectedIds());
  }

  private broadcastState() {
    const msg: ServerMessage = {
      type: "state",
      roomCode: this.name,
      phase: this.game?.phase ?? "lobby",
      players: this.players(),
      settings: this.settings,
    };
    this.broadcast(JSON.stringify(msg));
  }
}

function send(connection: Connection, msg: ServerMessage) {
  connection.send(JSON.stringify(msg));
}

// Sends a joiner what the others already have in this phase.
function catchUp(connection: Connection, game: Game) {
  if (game.phase !== "results") send(connection, questionMessage(game));
  if (game.phase !== "question") send(connection, phaseMessage(game));
}

function phaseMessage(game: Game): ServerMessage {
  switch (game.phase) {
    case "question":
      return questionMessage(game);
    case "reveal":
      return revealMessage(game);
    case "results":
      return resultsMessage(game);
  }
}

// No correct index until the reveal.
function questionMessage(game: Game): QuestionMessage {
  const { text, options, tr, hard = false } = game.questions[game.index];
  const timeLeft = Math.max(game.deadline - Date.now(), 0);
  return {
    type: "question",
    index: game.index,
    text,
    options,
    ...(tr && { tr }),
    hard,
    total: game.questions.length,
    timeLimit: game.timeLimit,
    timeLeft,
  };
}

function revealMessage(game: Game): RevealMessage {
  return {
    type: "reveal",
    correct: game.questions[game.index].correct,
    scores: sortScores(game.players),
    answersByPlayer: Object.fromEntries(game.answers.map((a) => [a.id, a.choice])),
    pointsByPlayer: pointsByPlayer(game),
  };
}

// Points for each answer to the current question.
function pointsByPlayer(game: Game): Record<string, number> {
  const { correct, hard = false } = game.questions[game.index];
  return Object.fromEntries(
    game.answers.map((a) => [
      a.id,
      answerPoints(a.choice === correct, game.deadline - a.at, game.timeLimit, hard),
    ]),
  );
}

function resultsMessage(game: Game): ResultsMessage {
  return { type: "results", finalScores: sortScores(game.players) };
}
