import { GAME_KINDS, type GameKind, type Settings } from "../../shared/protocol";
import type { GameModule } from "./module";
import { blackjack } from "./blackjack";
import type { Game as BlackjackGame } from "./blackjack/game";
import { trivia } from "./trivia";
import type { Game as TriviaGame } from "./trivia/game";

// Any stored game.
export type Game = TriviaGame | BlackjackGame;

const GAMES: Record<GameKind, GameModule<Game, Settings>> = { trivia, blackjack };

export function gameModule(kind: GameKind): GameModule<Game, Settings> {
  return GAMES[kind];
}

// A game stored before games had a kind is trivia.
export function loadGame(stored: unknown): Game | null {
  if (typeof stored !== "object" || stored === null) return null;
  return { kind: "trivia", ...stored } as Game;
}

// Settings from a message, for the game they name; trivia when they name none.
export function parseSettings(raw: Record<string, unknown>): Settings | null {
  const kind = raw.game === undefined ? "trivia" : raw.game;
  return isGameKind(kind) ? GAMES[kind].parseSettings(raw) : null;
}

// Stored settings, with the default for each field that is missing or no longer valid.
// Settings stored before games had a kind, or for a game that went, become trivia's.
export function loadSettings(stored: unknown): Settings {
  const s: Record<string, unknown> =
    typeof stored === "object" && stored !== null ? { ...stored } : {};
  return GAMES[isGameKind(s.game) ? s.game : "trivia"].loadSettings(s);
}

// The first game whose intent this is.
export function parseIntent(raw: Record<string, unknown>) {
  for (const kind of GAME_KINDS) {
    const intent = GAMES[kind].parseIntent(raw);
    if (intent) return intent;
  }
  return null;
}

function isGameKind(value: unknown): value is GameKind {
  return GAME_KINDS.some((kind) => kind === value);
}
