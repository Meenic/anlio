import {
  type BlackjackIntent,
  type BlackjackMessage,
  type BlackjackPhase,
  type BlackjackSettings,
  DEFAULT_BLACKJACK_SETTINGS,
} from "./games/blackjack";
import {
  DEFAULT_TRIVIA_SETTINGS,
  type TriviaIntent,
  type TriviaMessage,
  type TriviaPhase,
  type TriviaSettings,
} from "./games/trivia";

// Room codes: 4–6 letters, uppercase.
export const ROOM_CODE_PATTERN = /^[A-Z]{4,6}$/;
export const NAME_MAX_LENGTH = 20;
// Seats in a room, away ones and watchers included.
export const MAX_PLAYERS = 12;
// The client maps each colour number to a token.
export const AVATAR_COLOURS = 4;
// Each game's id; its code lives under games/ on each side.
export const GAME_KINDS = ["trivia", "blackjack"] as const;
// The only chat messages: players send an id, never text.
// The client's language files hold the phrases.
export const CHAT_PHRASES = [
  "hi",
  "ready",
  "luck",
  "nice",
  "close",
  "gg",
  "easy",
  "guess",
  "rigged",
  "brain",
  "skill",
  "hurry",
] as const;
export const CHAT_EMOJIS = [
  { id: "thumbs", text: "👍" },
  { id: "laugh", text: "😂" },
  { id: "wow", text: "😮" },
  { id: "think", text: "🤔" },
  { id: "fire", text: "🔥" },
  { id: "party", text: "🎉" },
  { id: "clown", text: "🤡" },
  { id: "poop", text: "💩" },
  { id: "devil", text: "😈" },
  { id: "heart", text: "❤️" },
] as const;
export const CHAT_IDS: readonly ChatId[] = [...CHAT_PHRASES, ...CHAT_EMOJIS.map((e) => e.id)];
// One chat message per seat in this many ms; faster ones are dropped.
export const CHAT_GAP_MS = 2_000;
// A tab's secret token: 16 random bytes as hex.
export const TOKEN_PATTERN = /^[0-9a-f]{32}$/;
// Close code for a socket whose seat a newer connection took.
export const REPLACED_CLOSE_CODE = 4001;
// Close code for a join that would need a seat in a full room.
export const ROOM_FULL_CLOSE_CODE = 4002;
// Close code for a message to a room nobody created.
export const ROOM_NOT_FOUND_CLOSE_CODE = 4003;
// POST here for a new room's code: `{ code }`.
export const NEW_ROOM_PATH = "/parties/new";

// PartyServer routes /parties/<party>/<room>; "room" is the kebab-cased `Room` binding.
export const PARTY = "room";

export type GameKind = (typeof GAME_KINDS)[number];

// "lobby" and "results" are the room's; the rest belong to the running game.
export type Phase = "lobby" | "results" | TriviaPhase | BlackjackPhase;

export type ChatPhraseId = (typeof CHAT_PHRASES)[number];

export type ChatId = ChatPhraseId | (typeof CHAT_EMOJIS)[number]["id"];

// Why the server refused a message; the client has the words.
export type ErrorCode =
  | "invalidMessage"
  | "nicknameRequired"
  | "hostOnlySettings"
  | "hostOnlyStart"
  | "hostOnlyPlayAgain";

// The next game's settings; `game` says which game they are for.
export type Settings = TriviaSettings | BlackjackSettings;

// Each game's settings until the host changes them.
export const GAME_DEFAULTS: Record<GameKind, Settings> = {
  trivia: DEFAULT_TRIVIA_SETTINGS,
  blackjack: DEFAULT_BLACKJACK_SETTINGS,
};

export const DEFAULT_SETTINGS: Settings = DEFAULT_TRIVIA_SETTINGS;

export type Player = {
  id: string;
  name: string;
  isHost: boolean;
  // Joined while a game runs; plays from the next one.
  watching: boolean;
  // Has a seat but no open connection.
  away: boolean;
  // Done with the current step, such as answering a question. False outside the game.
  answered: boolean;
  // 0 in the lobby and for watchers.
  score: number;
  // Avatar colour, 0 to AVATAR_COLOURS - 1.
  colour: number;
};

// Score lists are sorted by score, highest first.
export type PlayerScore = {
  id: string;
  name: string;
  score: number;
};

// What a player does in a running game.
export type GameIntent = TriviaIntent | BlackjackIntent;

export type ClientMessage =
  // `resume`: this browser's last token for the room, to take back an away seat.
  | { type: "join"; name: string; token: string; resume?: string }
  | ({ type: "settings" } & Settings)
  | { type: "start" }
  | { type: "playAgain" }
  | { type: "chat"; id: ChatId }
  | GameIntent;

export type ResultsMessage = { type: "results"; finalScores: PlayerScore[] };

export type ServerMessage =
  // Sent only to the joining connection: its public player id.
  | { type: "welcome"; id: string }
  // `game`: the running game, or in the lobby the next one.
  | {
      type: "state";
      roomCode: string;
      game: GameKind;
      phase: Phase;
      players: Player[];
      settings: Settings;
    }
  | ResultsMessage
  // `from`: the sender's public id.
  | { type: "chat"; from: string; id: ChatId }
  | { type: "error"; code: ErrorCode }
  | TriviaMessage
  | BlackjackMessage;
