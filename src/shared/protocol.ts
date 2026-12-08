// Room codes: 4–6 letters, uppercase.
export const ROOM_CODE_PATTERN = /^[A-Z]{4,6}$/;
export const NAME_MAX_LENGTH = 20;
export const OPTION_COUNT = 4;
export const QUESTION_COUNT = 10;
export const QUESTION_TIME_MS = 15_000;

// PartyServer routes /parties/<party>/<room>; "room" is the kebab-cased `Room` binding.
export const PARTY = "room";

export type Phase = "lobby" | "question" | "reveal" | "results";

export type Player = {
  id: string;
  name: string;
  isHost: boolean;
  // Joined while a game runs; plays from the next one.
  watching: boolean;
};

// Score lists are sorted by score, highest first.
export type PlayerScore = {
  id: string;
  name: string;
  score: number;
};

export type ClientMessage =
  | { type: "join"; name: string }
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
  | { type: "state"; roomCode: string; phase: Phase; players: Player[] }
  | QuestionMessage
  | RevealMessage
  | ResultsMessage
  | { type: "error"; message: string };
