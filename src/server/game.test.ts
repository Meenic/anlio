import { describe, expect, it } from "vitest";
import type { BankQuestion } from "./bank";
import { answerPoints, canAnswer, type Game, hardCount, pickQuestions, sortScores } from "./game";

describe("answerPoints", () => {
  const LIMIT = 15_000;

  it("gives 100 for a correct answer with the full time left", () => {
    expect(answerPoints(true, LIMIT, LIMIT, false)).toBe(100);
  });

  it("gives 75 for a correct answer halfway", () => {
    expect(answerPoints(true, LIMIT / 2, LIMIT, false)).toBe(75);
  });

  it("gives 50 for a correct answer at the deadline", () => {
    expect(answerPoints(true, 0, LIMIT, false)).toBe(50);
  });

  it("gives 0 for a wrong answer, however fast", () => {
    expect(answerPoints(false, LIMIT, LIMIT, false)).toBe(0);
    expect(answerPoints(false, 0, LIMIT, false)).toBe(0);
    expect(answerPoints(false, LIMIT, LIMIT, true)).toBe(0);
  });

  it("doubles a hard question, speed bonus included", () => {
    expect(answerPoints(true, LIMIT, LIMIT, true)).toBe(200);
    expect(answerPoints(true, LIMIT / 2, LIMIT, true)).toBe(150);
    expect(answerPoints(true, 0, LIMIT, true)).toBe(100);
  });

  it("clamps the time left to the question's length", () => {
    expect(answerPoints(true, -1000, LIMIT, false)).toBe(50);
    expect(answerPoints(true, LIMIT * 2, LIMIT, false)).toBe(100);
  });

  it("scales the speed bonus to another time limit", () => {
    expect(answerPoints(true, 10_000, 10_000, false)).toBe(100);
    expect(answerPoints(true, 2_500, 10_000, false)).toBe(63);
    expect(answerPoints(true, 15_000, 10_000, false)).toBe(100);
    // The same 5 s left is worth less when the question is longer.
    expect(answerPoints(true, 5_000, 10_000, false)).toBe(75);
    expect(answerPoints(true, 5_000, 30_000, false)).toBe(58);
    expect(answerPoints(true, 5_000, 30_000, true)).toBe(117);
  });
});

describe("sortScores", () => {
  it("puts the highest score first and keeps join order on ties", () => {
    const players = [
      { id: "a", name: "A", score: 500 },
      { id: "b", name: "B", score: 900 },
      { id: "c", name: "C", score: 500 },
    ];
    expect(sortScores(players).map((p) => p.id)).toEqual(["b", "a", "c"]);
  });

  it("leaves the given list alone", () => {
    const players = [
      { id: "a", name: "A", score: 0 },
      { id: "b", name: "B", score: 1 },
    ];
    sortScores(players);
    expect(players.map((p) => p.id)).toEqual(["a", "b"]);
  });
});

describe("canAnswer", () => {
  const deadline = 100_000;

  function game(overrides: Partial<Game> = {}): Game {
    return {
      phase: "question",
      questions: [],
      timeLimit: 15_000,
      index: 2,
      deadline,
      endsAt: deadline,
      players: [
        { id: "a", name: "A", score: 0 },
        { id: "b", name: "B", score: 0 },
      ],
      answers: [],
      ...overrides,
    };
  }

  it("accepts a player's first answer to the current question", () => {
    expect(canAnswer(game(), "a", 2, deadline - 5000)).toBe(true);
  });

  it("accepts an answer exactly at the deadline", () => {
    expect(canAnswer(game(), "a", 2, deadline)).toBe(true);
  });

  it("refuses an answer after the deadline", () => {
    expect(canAnswer(game(), "a", 2, deadline + 1)).toBe(false);
  });

  it("refuses a second answer from the same player", () => {
    const g = game({ answers: [{ id: "a", choice: 1, at: deadline - 9000 }] });
    expect(canAnswer(g, "a", 2, deadline - 5000)).toBe(false);
    expect(canAnswer(g, "b", 2, deadline - 5000)).toBe(true);
  });

  it("refuses an answer to another question", () => {
    expect(canAnswer(game(), "a", 1, deadline - 5000)).toBe(false);
    expect(canAnswer(game(), "a", 3, deadline - 5000)).toBe(false);
  });

  it("refuses someone who isn't in the game", () => {
    expect(canAnswer(game(), "watcher", 2, deadline - 5000)).toBe(false);
  });

  it("refuses answers outside the question phase", () => {
    expect(canAnswer(game({ phase: "reveal" }), "a", 2, deadline - 5000)).toBe(false);
    expect(canAnswer(game({ phase: "results" }), "a", 2, deadline - 5000)).toBe(false);
  });
});

describe("hardCount", () => {
  it("takes 1 hard question in 5", () => {
    expect([5, 10, 15, 20].map(hardCount)).toEqual([1, 2, 3, 4]);
  });
});

describe("pickQuestions", () => {
  // n questions at a level, with ids like "hard-0", and the level as the text.
  const make = (level: string, n: number): BankQuestion[] =>
    Array.from({ length: n }, (_, i) => ({
      id: `${level}-${i}`,
      level,
      en: { question: level, correct: `${level}-${i}`, wrong: ["b", "c", "d"] },
    }));
  const source = [...make("hard", 3), ...make("normal", 9)];
  const count = (qs: { text: string }[], level: string) =>
    qs.filter((q) => q.text === level).length;
  const ids = (qs: { options: string[]; correct: number }[]) => qs.map((q) => q.options[q.correct]);

  it("points correct at the right answer among the shuffled options", () => {
    for (const q of pickQuestions(source, 10, []).questions) {
      expect(q.options.toSorted()).toEqual([q.options[q.correct], "b", "c", "d"].toSorted());
      expect(q.options[q.correct]).toMatch(/^(hard|normal)-\d$/);
    }
  });

  it("shuffles a Turkish version in the same order, and leaves it out when missing", () => {
    const bilingual: BankQuestion = {
      id: "x",
      level: "normal",
      en: { question: "q", correct: "right", wrong: ["b", "c", "d"] },
      tr: { question: "soru", correct: "doğru", wrong: ["b2", "c2", "d2"] },
    };
    const inTurkish: Record<string, string> = { right: "doğru", b: "b2", c: "c2", d: "d2" };
    for (let i = 0; i < 10; i++) {
      const [q] = pickQuestions([bilingual], 1, []).questions;
      expect(q.tr?.text).toBe("soru");
      expect(q.tr?.options).toEqual(q.options.map((o) => inTurkish[o]));
      expect(q.tr?.options[q.correct]).toBe("doğru");
    }
    expect(pickQuestions(source, 5, []).questions.some((q) => "tr" in q)).toBe(false);
  });

  it("takes 1 hard question in 5 and marks them", () => {
    const { questions } = pickQuestions(source, 10, []);
    expect(questions).toHaveLength(10);
    expect(count(questions, "hard")).toBe(2);
    for (const q of questions) expect(q.hard).toBe(q.text === "hard");
  });

  it("skips played questions and adds the new ones to the played ids", () => {
    const played = ["hard-0", "normal-0", "normal-1"];
    const picked = pickQuestions(source, 5, played);
    for (const id of played) expect(ids(picked.questions)).not.toContain(id);
    expect(picked.played.toSorted()).toEqual([...played, ...ids(picked.questions)].toSorted());
  });

  it("starts a level over once all of it has been played, unplayed ones first", () => {
    const played = ["hard-0", "hard-1", ...make("normal", 9).map((q) => q.id)];
    const picked = pickQuestions(source, 10, played);
    const got = ids(picked.questions);
    expect(new Set(got).size).toBe(10);
    // hard-2 is the only unplayed hard question.
    expect(got).toContain("hard-2");
    expect(picked.played.filter((id) => id.startsWith("hard")).toSorted()).toEqual(
      got.filter((id) => id.startsWith("hard")).toSorted(),
    );
    expect(picked.played.filter((id) => id.startsWith("normal")).toSorted()).toEqual(
      got.filter((id) => id.startsWith("normal")).toSorted(),
    );
  });

  it("never repeats a question until its level has all been played", () => {
    let played: string[] = [];
    const seen: string[] = [];
    // 9 normal questions, 4 a game: the first two games repeat none.
    for (let game = 0; game < 2; game++) {
      const picked = pickQuestions(source, 5, played);
      seen.push(...ids(picked.questions).filter((id) => id.startsWith("normal")));
      played = picked.played;
    }
    expect(new Set(seen).size).toBe(8);
  });
});
