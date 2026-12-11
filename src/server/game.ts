import type { PlayerScore, QuestionText } from "../shared/protocol";
import type { BankQuestion, BankText } from "./bank";

// A question as the room asks it: options shuffled, `correct` is an index into them.
// `text` and `options` are English; `tr` has the options in the same order.
// `hard` is missing in games saved before hard questions.
export type GameQuestion = QuestionText & { tr?: QuestionText; correct: number; hard?: boolean };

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

// One answer per player per question, before the deadline, from players in the game.
export function canAnswer(game: Game, id: string, index: number, now: number): boolean {
  if (game.phase !== "question" || index !== game.index || now > game.deadline) return false;
  return game.players.some((p) => p.id === id) && !game.answers.some((a) => a.id === id);
}

// Hard questions in a game of `count`.
export function hardCount(count: number): number {
  return Math.round(count / 5);
}

// `count` questions in random order, each with its options shuffled, unplayed ones first.
// A level whose questions have all been played starts over. `played` is the ids to store.
export function pickQuestions(
  source: readonly BankQuestion[],
  count: number,
  played: readonly string[],
): { questions: GameQuestion[]; played: string[] } {
  const ids = new Set(played);
  const picked: BankQuestion[] = [];
  const hard = hardCount(count);
  for (const [level, wanted] of [
    ["hard", hard],
    ["normal", count - hard],
  ] as const) {
    const all = source.filter((q) => q.level === level);
    let take = shuffle(all.filter((q) => !ids.has(q.id))).slice(0, wanted);
    if (take.length < wanted) {
      const again = shuffle(all.filter((q) => ids.has(q.id)));
      take = [...take, ...again.slice(0, wanted - take.length)];
      for (const q of all) ids.delete(q.id);
    }
    for (const q of take) ids.add(q.id);
    picked.push(...take);
  }
  return { questions: shuffle(picked).map(toGameQuestion), played: [...ids] };
}

function toGameQuestion({ level, en, tr }: BankQuestion): GameQuestion {
  const order = shuffle([en.correct, ...en.wrong].map((_, i) => i));
  const asked = (t: BankText) => {
    const all = [t.correct, ...t.wrong];
    return { text: t.question, options: order.map((i) => all[i]) };
  };
  return {
    ...asked(en),
    ...(tr && { tr: asked(tr) }),
    correct: order.indexOf(0),
    hard: level === "hard",
  };
}

// 50 for a correct answer plus up to 50 for speed, doubled when hard; 0 for a wrong one.
export function answerPoints(
  correct: boolean,
  timeLeftMs: number,
  timeLimitMs: number,
  hard: boolean,
): number {
  if (!correct) return 0;
  const left = Math.min(Math.max(timeLeftMs, 0), timeLimitMs);
  return Math.round((50 + (50 * left) / timeLimitMs) * (hard ? 2 : 1));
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
