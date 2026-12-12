// Room codes: 4–6 letters, uppercase.
export const ROOM_CODE_PATTERN = /^[A-Z]{4,6}$/;
export const NAME_MAX_LENGTH = 20;
// Seats in a room, away ones and watchers included.
export const MAX_PLAYERS = 12;
// The client maps each colour number to a token.
export const AVATAR_COLOURS = 4;
export const OPTION_COUNT = 4;
// The host's choices, in the lobby's order.
export const QUESTION_COUNTS = [5, 10, 15, 20];
export const TIME_LIMITS_MS = [10_000, 15_000, 20_000, 30_000];
// "any" plays every category; each other id is a file in data/questions/.
// The client's language files hold the labels.
export const CATEGORIES = [
  "any",
  "general",
  "games",
  "screen",
  "football",
  "geography",
  "history",
  "tech",
] as const;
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

export type Phase = "lobby" | "question" | "reveal" | "results";

export type CategoryId = (typeof CATEGORIES)[number];

export type ChatPhraseId = (typeof CHAT_PHRASES)[number];

export type ChatId = ChatPhraseId | (typeof CHAT_EMOJIS)[number]["id"];

// Why the server refused a message; the client has the words.
export type ErrorCode =
  | "invalidMessage"
  | "nicknameRequired"
  | "hostOnlySettings"
  | "hostOnlyStart"
  | "hostOnlyPlayAgain";

// A question's words in one language, options in the order they are shown.
export type QuestionText = { text: string; options: string[] };

// The next game's settings. `timeLimit` is in ms.
export type Settings = {
  count: number;
  timeLimit: number;
  category: CategoryId;
};

export const DEFAULT_SETTINGS: Settings = {
  count: 10,
  timeLimit: 15_000,
  category: "any",
};

export type Player = {
  id: string;
  name: string;
  isHost: boolean;
  // Joined while a game runs; plays from the next one.
  watching: boolean;
  // Has a seat but no open connection.
  away: boolean;
  // False outside questions.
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

export type ClientMessage =
  // `resume`: this browser's last token for the room, to take back an away seat.
  | { type: "join"; name: string; token: string; resume?: string }
  | ({ type: "settings" } & Settings)
  | { type: "start" }
  | { type: "answer"; questionIndex: number; choice: number }
  | { type: "playAgain" }
  | { type: "chat"; id: ChatId };

// `text` and `options` are English. `tr` has the same options in the same order,
// when the question has a Turkish version.
export type QuestionMessage = QuestionText & {
  type: "question";
  index: number;
  tr?: QuestionText;
  // Scores double.
  hard: boolean;
  // Questions in this game.
  total: number;
  // The game's ms per question.
  timeLimit: number;
  // Ms left when the server sent it.
  timeLeft: number;
};

export type RevealMessage = {
  type: "reveal";
  correct: number;
  scores: PlayerScore[];
  // Player id to choice; players who didn't answer are missing.
  answersByPlayer: Record<string, number>;
  // Player id to the points their answer scored; same players as answersByPlayer.
  pointsByPlayer: Record<string, number>;
};

export type ResultsMessage = { type: "results"; finalScores: PlayerScore[] };

export type ServerMessage =
  // Sent only to the joining connection: its public player id.
  | { type: "welcome"; id: string }
  | { type: "state"; roomCode: string; phase: Phase; players: Player[]; settings: Settings }
  | QuestionMessage
  | RevealMessage
  | ResultsMessage
  // `from`: the sender's public id.
  | { type: "chat"; from: string; id: ChatId }
  | { type: "error"; code: ErrorCode };
