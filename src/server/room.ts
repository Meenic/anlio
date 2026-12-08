import { type Connection, Server, type WSMessage } from "partyserver";
import {
  type ClientMessage,
  NAME_MAX_LENGTH,
  OPTION_COUNT,
  type Player,
  type PlayerScore,
  QUESTION_COUNT,
  QUESTION_TIME_MS,
  type QuestionMessage,
  type ResultsMessage,
  type RevealMessage,
  type ServerMessage,
} from "../shared/protocol";
import { answerPoints, type GameQuestion, pickQuestions, QUESTIONS, sortScores } from "./game";

// Stored on the WebSocket attachment, so it survives hibernation.
type PlayerState = { name: string; joinedAt: number };

// The running game, stored under GAME_KEY. No game means the room is in the lobby.
type Game = {
  phase: "question" | "reveal" | "results";
  questions: GameQuestion[];
  index: number;
  // The current question's deadline, in ms since the epoch.
  deadline: number;
  // When the current phase ends; the alarm is set for it.
  endsAt: number;
  // Players at start, in join order. Only they answer (D20), and leavers stay.
  players: PlayerScore[];
  // Answers to the current question, with the server time each arrived.
  answers: { id: string; choice: number; at: number }[];
};

const GAME_KEY = "game";
const REVEAL_TIME_MS = 4_000;
const MAX_MESSAGE_LENGTH = 1024;

export class Room extends Server {
  static options = { hibernate: true };

  // Copy of the stored game, reloaded after hibernation.
  private game: Game | null = null;

  onStart() {
    this.game = this.ctx.storage.kv.get<Game>(GAME_KEY) ?? null;
  }

  async onMessage(connection: Connection<PlayerState>, message: WSMessage) {
    const msg = parseClientMessage(message);
    if (!msg) {
      send(connection, { type: "error", message: "Invalid message" });
      return;
    }

    switch (msg.type) {
      case "join": {
        const name = cleanName(msg.name);
        if (!name) {
          send(connection, { type: "error", message: "Pick a nickname" });
          return;
        }
        connection.setState((prev) => ({
          name,
          joinedAt: prev?.joinedAt ?? Date.now(),
        }));
        if (this.game) catchUp(connection, this.game);
        this.broadcastState();
        return;
      }
      case "start": {
        if (!this.isHost(connection)) {
          send(connection, { type: "error", message: "Only the host can start the game" });
          return;
        }
        if (!this.game) await this.startGame();
        return;
      }
      case "answer": {
        await this.answer(connection.id, msg.questionIndex, msg.choice);
        return;
      }
      case "playAgain": {
        if (!this.isHost(connection)) {
          send(connection, { type: "error", message: "Only the host can start a new game" });
          return;
        }
        if (this.game?.phase === "results") {
          this.save(null);
          this.broadcastState();
        }
        return;
      }
    }
  }

  // getConnections() only yields open sockets, so the closed one is already gone.
  async onClose() {
    const game = this.game;
    if (this.connectedIds().size === 0) {
      await this.clear();
    } else if (game?.phase === "question" && this.everyoneAnswered(game)) {
      await this.reveal(game);
    } else {
      this.broadcastState();
    }
  }

  async onAlarm() {
    const game = this.game;
    if (!game || game.phase === "results") return;
    if (this.connectedIds().size === 0) {
      await this.clear();
      return;
    }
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

  private async startGame() {
    await this.ask(
      {
        phase: "question",
        questions: pickQuestions(QUESTIONS, QUESTION_COUNT),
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
    game.deadline = Date.now() + QUESTION_TIME_MS;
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

  // One answer per player per question, before the deadline, from players in the game.
  private async answer(id: string, index: number, choice: number) {
    const game = this.game;
    const now = Date.now();
    if (game?.phase !== "question" || index !== game.index || now > game.deadline) return;
    if (!game.players.some((p) => p.id === id) || game.answers.some((a) => a.id === id)) return;
    game.answers.push({ id, choice, at: now });
    if (this.everyoneAnswered(game)) {
      await this.reveal(game);
    } else {
      this.save(game);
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

  // With a compatibility date from 2026-02-24, deleteAll() also removes the alarm.
  private async clear() {
    this.game = null;
    await this.ctx.storage.deleteAll();
  }

  private connectedIds(): Set<string> {
    return new Set(Array.from(this.getConnections(), (c) => c.id));
  }

  // Joined players in join order. The first one is the host.
  private players(): Player[] {
    const joined: { id: string; state: PlayerState }[] = [];
    for (const conn of this.getConnections<PlayerState>()) {
      if (conn.state) joined.push({ id: conn.id, state: conn.state });
    }
    joined.sort((a, b) => a.state.joinedAt - b.state.joinedAt);
    const game = this.game;
    return joined.map((p, i) => ({
      id: p.id,
      name: p.state.name,
      isHost: i === 0,
      watching: !!game && !game.players.some((g) => g.id === p.id),
    }));
  }

  private isHost(connection: Connection): boolean {
    return this.players()[0]?.id === connection.id;
  }

  private broadcastState() {
    const msg: ServerMessage = {
      type: "state",
      roomCode: this.name,
      phase: this.game?.phase ?? "lobby",
      players: this.players(),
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
  const { text, options } = game.questions[game.index];
  const timeLeft = Math.max(game.deadline - Date.now(), 0);
  return { type: "question", index: game.index, text, options, timeLeft };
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
  const { correct } = game.questions[game.index];
  return Object.fromEntries(
    game.answers.map((a) => [a.id, answerPoints(a.choice === correct, game.deadline - a.at)]),
  );
}

function resultsMessage(game: Game): ResultsMessage {
  return { type: "results", finalScores: sortScores(game.players) };
}

// Checks type and shape, and keeps only the known fields.
function parseClientMessage(raw: WSMessage): ClientMessage | null {
  if (typeof raw !== "string" || raw.length > MAX_MESSAGE_LENGTH) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof data !== "object" || data === null) return null;
  const msg = data as Record<string, unknown>;
  switch (msg.type) {
    case "join":
      return typeof msg.name === "string" ? { type: "join", name: msg.name } : null;
    case "start":
      return { type: "start" };
    case "answer": {
      const { questionIndex, choice } = msg;
      if (!isIntInRange(questionIndex, 0, Number.MAX_SAFE_INTEGER)) return null;
      if (!isIntInRange(choice, 0, OPTION_COUNT - 1)) return null;
      return { type: "answer", questionIndex, choice };
    }
    case "playAgain":
      return { type: "playAgain" };
    default:
      return null;
  }
}

function isIntInRange(value: unknown, min: number, max: number): value is number {
  return Number.isInteger(value) && (value as number) >= min && (value as number) <= max;
}

function cleanName(raw: string): string {
  return raw
    .replace(/<[^>]*>/g, "") // tags
    .replace(/[<>\p{Cc}]/gu, "") // stray brackets, control chars
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, NAME_MAX_LENGTH)
    .trim();
}
