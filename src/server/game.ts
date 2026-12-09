import questions from "../../data/questions.json";
import type { CategoryId, DifficultyId, PlayerScore } from "../shared/protocol";
import { BROAD_CATEGORIES } from "./broad";

// One entry in data/questions.json.
export type SourceQuestion = {
  category: string;
  difficulty: string;
  question: string;
  correct: string;
  incorrect: string[];
};

// A question as the room asks it: options shuffled, `correct` is an index into them.
export type GameQuestion = { text: string; options: string[]; correct: number };

// The running game, as the room stores it.
export type Game = {
  phase: "question" | "reveal" | "results";
  questions: GameQuestion[];
  // Ms per question.
  timeLimit: number;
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

export const QUESTIONS: readonly SourceQuestion[] = questions;

// The Open Trivia DB categories in each group. The rest come up only under "any".
export const CATEGORY_SOURCES: Record<Exclude<CategoryId, "any">, string[]> = {
  games: ["Entertainment: Video Games"],
  screen: [
    "Entertainment: Film",
    "Entertainment: Television",
    "Entertainment: Japanese Anime & Manga",
    "Entertainment: Cartoon & Animations",
  ],
  music: ["Entertainment: Music", "Entertainment: Musicals & Theatres"],
  science: [
    "Science & Nature",
    "Science: Computers",
    "Science: Mathematics",
    "Science: Gadgets",
    "Animals",
  ],
  history: ["History", "Mythology", "Politics"],
  general: ["General Knowledge"],
  geography: ["Geography"],
};

// The questions in a category. Easy on "any" keeps only the broad categories.
export function questionsIn(
  source: readonly SourceQuestion[],
  category: CategoryId,
  difficulty: DifficultyId,
): readonly SourceQuestion[] {
  if (category === "any" && difficulty === "mixed") return source;
  const names = category === "any" ? BROAD_CATEGORIES : CATEGORY_SOURCES[category];
  return source.filter((q) => names.includes(q.category));
}

// One answer per player per question, before the deadline, from players in the game.
export function canAnswer(game: Game, id: string, index: number, now: number): boolean {
  if (game.phase !== "question" || index !== game.index || now > game.deadline) return false;
  return game.players.some((p) => p.id === id) && !game.answers.some((a) => a.id === id);
}

// Up to `count` random questions, each with its options in random order.
export function pickQuestions(
  source: readonly SourceQuestion[],
  count: number,
  difficulty: DifficultyId,
): GameQuestion[] {
  return chooseQuestions(source, count, difficulty).map((q) => {
    const all = [q.correct, ...q.incorrect];
    const order = shuffle(all.map((_, i) => i));
    return { text: q.question, options: order.map((i) => all[i]), correct: order.indexOf(0) };
  });
}

// "easy": easy questions first, then medium ones, never hard ones.
function chooseQuestions(
  source: readonly SourceQuestion[],
  count: number,
  difficulty: DifficultyId,
): SourceQuestion[] {
  if (difficulty === "mixed") return shuffle(source).slice(0, count);
  const at = (level: string) => shuffle(source.filter((q) => q.difficulty === level));
  return shuffle([...at("easy"), ...at("medium")].slice(0, count));
}

// 500 for a correct answer plus up to 500 for speed; 0 for a wrong one.
export function answerPoints(correct: boolean, timeLeftMs: number, timeLimitMs: number): number {
  if (!correct) return 0;
  const left = Math.min(Math.max(timeLeftMs, 0), timeLimitMs);
  return Math.round(500 + (500 * left) / timeLimitMs);
}

// Highest score first; ties keep the given order (join order).
export function sortScores(players: readonly PlayerScore[]): PlayerScore[] {
  return [...players].sort((a, b) => b.score - a.score);
}

function shuffle<T>(items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
