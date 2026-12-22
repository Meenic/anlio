import { type Connection, Server, type WSMessage } from "partyserver";
import {
  type ChatId,
  DEFAULT_SETTINGS,
  type GameIntent,
  type Player,
  REPLACED_CLOSE_CODE,
  ROOM_FULL_CLOSE_CODE,
  ROOM_NOT_FOUND_CLOSE_CODE,
  type ServerMessage,
  type Settings,
} from "../shared/protocol";
import { canChat } from "./chat";
import { type Game, gameModule, loadGame, loadSettings } from "./games";
import { resultsMessage } from "./games/module";
import { cleanName, parseClientMessage } from "./messages";
import { dropAway, hostId, type Seat, type SeatRequest, takeSeat } from "./players";

// Stored on the WebSocket attachment, so it survives hibernation: the seat's public id.
type PlayerState = { id: string };

// The running game is stored under GAME_KEY. No game means the room is in the lobby.
const GAME_KEY = "game";
// The seats, in join order.
const SEATS_KEY = "players";
// The host's settings for the next game. None means the defaults.
const SETTINGS_KEY = "settings";
// Set when the Worker hands out this room's code.
const CLAIMED_KEY = "claimed";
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
    this.game = loadGame(this.ctx.storage.kv.get(GAME_KEY));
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
        if (connection.state) return;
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
        if (!this.game) this.saveSettings(loadSettings(msg));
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
      default: {
        const id = connection.state?.id;
        if (id) await this.act(id, msg);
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
    this.sendJoined({ type: "chat", from, id });
  }

  // getConnections() only yields open sockets, so the closed one is already gone.
  // An empty room keeps its seats and game until the alarm clears it.
  async onClose(connection: Connection<PlayerState>) {
    const game = this.game;
    if (!this.inUse()) {
      await this.ctx.storage.deleteAll();
      return;
    }
    // Never joined, or replaced by a newer socket on its seat.
    if (!connection.state) return;
    const connected = this.connectedIds();
    if (connected.size === 0) {
      await this.ctx.storage.setAlarm(Date.now() + EMPTY_ROOM_MS);
      return;
    }
    if (!game || game.phase === "results") {
      this.broadcastState();
      return;
    }
    const changed = await this.change(game, (g) =>
      gameModule(g.kind).onLeave(g, Date.now(), connected),
    );
    if (!changed) this.broadcastState();
  }

  // A socket that ends in an error, such as an invalid frame, gets no onClose.
  async onError(connection: Connection<PlayerState>, error: unknown) {
    console.error("Socket error", error);
    await this.onClose(connection);
  }

  async onAlarm() {
    const connected = this.connectedIds();
    if (connected.size === 0) {
      await this.clear();
      return;
    }
    const game = this.game;
    if (!game || game.phase === "results") return;
    // Early or stale: the current phase hasn't ended yet.
    const now = Date.now();
    if (now < game.endsAt) {
      await this.ctx.storage.setAlarm(game.endsAt);
      return;
    }
    await this.change(game, (g) => gameModule(g.kind).onAlarm(g, now, connected));
  }

  // The seat for this token, with any other socket on it closed.
  // A join that needs a new seat in a full room is closed instead.
  private async join(connection: Connection<PlayerState>, request: SeatRequest) {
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
        // A message still on its way from the old socket finds no seat.
        other.setState(null);
        other.close(REPLACED_CLOSE_CODE, "Playing in another tab");
      }
    }
    connection.setState({ id: seat.id });
    send(connection, { type: "welcome", id: seat.id });
    const game = this.game;
    if (game) {
      const caughtUp =
        game.phase === "results"
          ? [resultsMessage(game)]
          : gameModule(game.kind).catchUp(game, Date.now());
      for (const msg of caughtUp) send(connection, msg);
    }
    // The room was empty, so its alarm is the clearing one: put the game's back.
    if (connected.size === 0 && game && game.phase !== "results") {
      await this.ctx.storage.setAlarm(game.endsAt);
    }
    this.broadcastState();
  }

  private async startGame() {
    this.dropAwaySeats();
    const players = this.players().map(({ id, name }) => ({ id, name, score: 0 }));
    const started = gameModule(this.settings.game).start(
      this.settings,
      players,
      this.ctx.storage.kv,
      Date.now(),
    );
    await this.enter(started.game, started.send);
  }

  private async act(id: string, intent: GameIntent) {
    const game = this.game;
    if (!game || game.phase === "results") return;
    const connected = this.connectedIds();
    await this.change(game, (g) => gameModule(g.kind).act(g, id, intent, Date.now(), connected));
  }

  // Runs a module function on the game; if it changed the game, enters the result.
  // False if nothing changed.
  private async change(game: Game, run: (game: Game) => ServerMessage[] | null): Promise<boolean> {
    const endsAt = game.endsAt;
    const sent = run(game);
    if (!sent) return false;
    await this.enter(game, sent, endsAt);
    return true;
  }

  // Saves the game, sends its messages then the state, and sets the alarm
  // unless the game is over or its end is still `endsAt`.
  private async enter(game: Game, sent: ServerMessage[], endsAt?: number) {
    this.save(game);
    for (const msg of sent) this.sendJoined(msg);
    this.broadcastState();
    if (game.phase !== "results" && game.endsAt !== endsAt) {
      await this.ctx.storage.setAlarm(game.endsAt);
    }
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
    if (JSON.stringify(settings) === JSON.stringify(this.settings)) return;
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
        answered: !!game && gameModule(game.kind).done(game, id),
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
      game: this.game?.kind ?? this.settings.game,
      phase: this.game?.phase ?? "lobby",
      players: this.players(),
      settings: this.settings,
    };
    this.sendJoined(msg);
  }

  // PartyServer's broadcast() also reaches sockets that haven't joined.
  private sendJoined(msg: ServerMessage) {
    const data = JSON.stringify(msg);
    for (const conn of this.getConnections<PlayerState>()) {
      if (conn.state) conn.send(data);
    }
  }
}

function send(connection: Connection, msg: ServerMessage) {
  connection.send(JSON.stringify(msg));
}
