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
// Groups of Open Trivia DB categories; game.ts maps them. "any" plays every question.
export const CATEGORIES = [
  { id: "any", label: "Any category" },
  { id: "games", label: "Video games" },
  { id: "screen", label: "Film, TV & anime" },
  { id: "music", label: "Music & theatre" },
  { id: "science", label: "Science & nature" },
  { id: "history", label: "History & myth" },
  { id: "general", label: "General knowledge" },
  { id: "geography", label: "Geography" },
] as const;
// "easy" tops up with medium questions when a category runs short; "mixed" plays every level.
export const DIFFICULTIES = [
  { id: "easy", label: "Easy" },
  { id: "mixed", label: "Mixed" },
] as const;
// The only chat messages: players send an id, never text.
export const CHAT_PHRASES = [
  { id: "hi", text: "Hi!" },
  { id: "ready", text: "Ready!" },
  { id: "luck", text: "Good luck!" },
  { id: "nice", text: "Nice one!" },
  { id: "close", text: "So close!" },
  { id: "gg", text: "GG" },
  { id: "easy", text: "Too easy" },
  { id: "guess", text: "Lucky guess" },
  { id: "rigged", text: "Rigged!" },
  { id: "brain", text: "Big brain" },
  { id: "skill", text: "Skill issue" },
  { id: "hurry", text: "Hurry up!" },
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
export const CHAT = [...CHAT_PHRASES, ...CHAT_EMOJIS];
// One chat message per seat in this many ms; faster ones are dropped.
export const CHAT_GAP_MS = 2_000;
// A tab's secret token: 16 random bytes as hex.
export const TOKEN_PATTERN = /^[0-9a-f]{32}$/;
// Close code for a socket whose seat a newer connection took.
export const REPLACED_CLOSE_CODE = 4001;
// Close code for a join that would need a seat in a full room.
export const ROOM_FULL_CLOSE_CODE = 4002;

// PartyServer routes /parties/<party>/<room>; "room" is the kebab-cased `Room` binding.
export const PARTY = "room";

export type Phase = "lobby" | "question" | "reveal" | "results";

export type CategoryId = (typeof CATEGORIES)[number]["id"];

export type DifficultyId = (typeof DIFFICULTIES)[number]["id"];

export type ChatId = (typeof CHAT)[number]["id"];

// The next game's settings. `timeLimit` is in ms.
export type Settings = {
  count: number;
  timeLimit: number;
  category: CategoryId;
  difficulty: DifficultyId;
};

export const DEFAULT_SETTINGS: Settings = {
  count: 10,
  timeLimit: 15_000,
  category: "any",
  difficulty: "easy",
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

export type QuestionMessage = {
  type: "question";
  index: number;
  text: string;
  options: string[];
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
  | { type: "error"; message: string };
