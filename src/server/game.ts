import questions from "../../data/questions.json";
import { type PlayerScore, QUESTION_TIME_MS } from "../shared/protocol";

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

export const QUESTIONS: readonly SourceQuestion[] = questions;

// `count` random questions, each with its options in random order.
export function pickQuestions(source: readonly SourceQuestion[], count: number): GameQuestion[] {
  return shuffle(source)
    .slice(0, count)
    .map((q) => {
      const all = [q.correct, ...q.incorrect];
      const order = shuffle(all.map((_, i) => i));
      return { text: q.question, options: order.map((i) => all[i]), correct: order.indexOf(0) };
    });
}

// 500 for a correct answer plus up to 500 for speed; 0 for a wrong one.
export function answerPoints(correct: boolean, timeLeftMs: number): number {
  if (!correct) return 0;
  const left = Math.min(Math.max(timeLeftMs, 0), QUESTION_TIME_MS);
  return Math.round(500 + (500 * left) / QUESTION_TIME_MS);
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
