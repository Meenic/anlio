import type { PlayerScore } from "../protocol";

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

export type CategoryId = (typeof CATEGORIES)[number];

export type TriviaPhase = "question" | "reveal";

// `timeLimit` is in ms.
export type TriviaSettings = {
  game: "trivia";
  count: number;
  timeLimit: number;
  category: CategoryId;
};

export const DEFAULT_TRIVIA_SETTINGS: TriviaSettings = {
  game: "trivia",
  count: 10,
  timeLimit: 15_000,
  category: "any",
};

export type TriviaIntent = { type: "answer"; questionIndex: number; choice: number };

// A question's words in one language, options in the order they are shown.
export type QuestionText = { text: string; options: string[] };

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

export type TriviaMessage = QuestionMessage | RevealMessage;
