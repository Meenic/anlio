import type { SourceQuestion } from "../src/server/game.ts";

// One question from api.php with encode=base64: every string is base64 of UTF-8.
export type RawQuestion = {
  type: string;
  difficulty: string;
  category: string;
  question: string;
  correct_answer: string;
  incorrect_answers: string[];
};

export function decode(text: string): string {
  return Buffer.from(text, "base64").toString("utf8").trim();
}

// Multiple-choice questions with 1 correct and 3 distinct incorrect answers, decoded.
// Drops questions whose text matches one in `seen`, and adds the kept ones to it.
export function toSourceQuestions(
  raw: readonly RawQuestion[],
  seen: Set<string>,
): SourceQuestion[] {
  const out: SourceQuestion[] = [];
  for (const r of raw) {
    if (decode(r.type) !== "multiple" || r.incorrect_answers.length !== 3) continue;
    const q: SourceQuestion = {
      category: decode(r.category),
      difficulty: decode(r.difficulty),
      question: decode(r.question),
      correct: decode(r.correct_answer),
      incorrect: r.incorrect_answers.map(decode),
    };
    const options = [q.correct, ...q.incorrect];
    if (options.some((o) => o === "") || new Set(options).size !== options.length) continue;
    const key = q.question.toLowerCase();
    if (q.question === "" || seen.has(key)) continue;
    seen.add(key);
    out.push(q);
  }
  return out;
}
