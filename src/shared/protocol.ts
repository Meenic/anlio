// Room codes: 4–6 letters, uppercase.
export const ROOM_CODE_PATTERN = /^[A-Z]{4,6}$/;
export const NAME_MAX_LENGTH = 20;
// Seats in a room, away ones and watchers included.
export const MAX_PLAYERS = 12;
// The client maps each colour number to a token.
export const AVATAR_COLOURS = 4;
export const OPTION_COUNT = 4;
export const QUESTION_COUNT = 10;
export const QUESTION_TIME_MS = 15_000;
// A tab's secret token: 16 random bytes as hex.
export const TOKEN_PATTERN = /^[0-9a-f]{32}$/;
// Close code for a socket whose seat a newer connection took.
export const REPLACED_CLOSE_CODE = 4001;
// Close code for a join that would need a seat in a full room.
export const ROOM_FULL_CLOSE_CODE = 4002;

// PartyServer routes /parties/<party>/<room>; "room" is the kebab-cased `Room` binding.
export const PARTY = "room";

export type Phase = "lobby" | "question" | "reveal" | "results";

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
  | { type: "start" }
  | { type: "answer"; questionIndex: number; choice: number }
  | { type: "playAgain" };

export type QuestionMessage = {
  type: "question";
  index: number;
  text: string;
  options: string[];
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
  | { type: "state"; roomCode: string; phase: Phase; players: Player[] }
  | QuestionMessage
  | RevealMessage
  | ResultsMessage
  | { type: "error"; message: string };
