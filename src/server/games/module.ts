import type {
  GameIntent,
  GameKind,
  PlayerScore,
  ResultsMessage,
  ServerMessage,
} from "../../shared/protocol";

// What every stored game has, so the room can run it without knowing the game.
export type BaseGame = {
  kind: GameKind;
  // "results" once the game is over; the game's own phases before that.
  phase: string;
  // When the current phase ends; the alarm is set for it.
  endsAt: number;
  // Players at start, in join order, with their scores. Only they play (D20), and leavers stay.
  players: PlayerScore[];
};

// One game's rules. `act`, `onAlarm` and `onLeave` change the game in place and return
// the messages to send everyone before the next `state`, or null when nothing changed.
export type GameModule<G extends BaseGame, S> = {
  // Settings from a message, whose `game` is already checked; null if a field is invalid.
  parseSettings(raw: Record<string, unknown>): S | null;
  // Stored settings, with the default for each field that is missing or no longer valid.
  loadSettings(stored: Record<string, unknown>): S;
  // A game intent's shape, or null if it isn't one of this game's.
  parseIntent(raw: Record<string, unknown>): GameIntent | null;
  start(
    settings: S,
    players: PlayerScore[],
    kv: SyncKvStorage,
    now: number,
  ): { game: G; send: ServerMessage[] };
  act(
    game: G,
    id: string,
    intent: GameIntent,
    now: number,
    connected: Set<string>,
  ): ServerMessage[] | null;
  // The current phase's end has passed, and someone is connected. Not called once the game is over.
  onAlarm(game: G, now: number, connected: Set<string>): ServerMessage[];
  // A player's socket closed and others are still connected.
  onLeave(game: G, now: number, connected: Set<string>): ServerMessage[] | null;
  // What a joiner needs to catch up with the others before the game is over.
  catchUp(game: G, now: number): ServerMessage[];
  // This player has done what the current phase asks of them.
  done(game: G, id: string): boolean;
};

// Every player in the game who is still connected is done.
export function everyoneDone<G extends BaseGame>(
  game: G,
  connected: Set<string>,
  done: (game: G, id: string) => boolean,
): boolean {
  return game.players.every((p) => !connected.has(p.id) || done(game, p.id));
}

// Highest score first; ties keep the given order (join order).
export function sortScores(players: readonly PlayerScore[]): PlayerScore[] {
  return [...players].sort((a, b) => b.score - a.score);
}

export function resultsMessage(game: BaseGame): ResultsMessage {
  return { type: "results", finalScores: sortScores(game.players) };
}
