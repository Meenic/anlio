import { describe, expect, it } from "vitest";
import { CATEGORIES, QUESTION_COUNTS } from "../shared/protocol";
import {
  answerPoints,
  CATEGORY_SOURCES,
  canAnswer,
  type Game,
  pickQuestions,
  QUESTIONS,
  questionsIn,
  type SourceQuestion,
  sortScores,
} from "./game";

describe("answerPoints", () => {
  const LIMIT = 15_000;

  it("gives 1000 for a correct answer with the full time left", () => {
    expect(answerPoints(true, LIMIT, LIMIT)).toBe(1000);
  });

  it("gives 750 for a correct answer halfway", () => {
    expect(answerPoints(true, LIMIT / 2, LIMIT)).toBe(750);
  });

  it("gives 500 for a correct answer at the deadline", () => {
    expect(answerPoints(true, 0, LIMIT)).toBe(500);
  });

  it("gives 0 for a wrong answer, however fast", () => {
    expect(answerPoints(false, LIMIT, LIMIT)).toBe(0);
    expect(answerPoints(false, 0, LIMIT)).toBe(0);
  });

  it("clamps the time left to the question's length", () => {
    expect(answerPoints(true, -1000, LIMIT)).toBe(500);
    expect(answerPoints(true, LIMIT * 2, LIMIT)).toBe(1000);
  });

  it("scales the speed bonus to another time limit", () => {
    expect(answerPoints(true, 10_000, 10_000)).toBe(1000);
    expect(answerPoints(true, 2_500, 10_000)).toBe(625);
    expect(answerPoints(true, 15_000, 10_000)).toBe(1000);
    // The same 5 s left is worth less when the question is longer.
    expect(answerPoints(true, 5_000, 10_000)).toBe(750);
    expect(answerPoints(true, 5_000, 30_000)).toBe(583);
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

describe("pickQuestions", () => {
  const source: SourceQuestion[] = Array.from({ length: 5 }, (_, i) => ({
    category: "Test",
    difficulty: "easy",
    question: `Q${i}`,
    correct: `right${i}`,
    incorrect: [`wrong${i}a`, `wrong${i}b`, `wrong${i}c`],
  }));

  it("picks distinct questions and points correct at the right option", () => {
    const picked = pickQuestions(source, 3);
    expect(picked).toHaveLength(3);
    expect(new Set(picked.map((q) => q.text)).size).toBe(3);
    for (const q of picked) {
      const i = Number(q.text.slice(1));
      expect(q.options.toSorted()).toEqual([`right${i}`, `wrong${i}a`, `wrong${i}b`, `wrong${i}c`]);
      expect(q.options[q.correct]).toBe(`right${i}`);
    }
  });

  it("picks all of them when there are fewer than asked", () => {
    expect(pickQuestions(source, 20)).toHaveLength(5);
  });
});

describe("questionsIn", () => {
  const source: SourceQuestion[] = [
    "Geography",
    "History",
    "Mythology",
    "Sports",
    "Entertainment: Film",
  ].map((category) => ({
    category,
    difficulty: "easy",
    question: category,
    correct: "a",
    incorrect: ["b", "c", "d"],
  }));
  const texts = (qs: readonly SourceQuestion[]) => qs.map((q) => q.question);

  it("keeps every question for any category", () => {
    expect(questionsIn(source, "any")).toHaveLength(5);
  });

  it("keeps only the group's categories", () => {
    expect(texts(questionsIn(source, "history"))).toEqual(["History", "Mythology"]);
    expect(texts(questionsIn(source, "screen"))).toEqual(["Entertainment: Film"]);
    expect(questionsIn(source, "games")).toEqual([]);
  });

  it("maps every group to categories in the question file", () => {
    const inFile = new Set(QUESTIONS.map((q) => q.category));
    for (const names of Object.values(CATEGORY_SOURCES)) {
      for (const name of names) expect(inFile).toContain(name);
    }
  });

  it("has enough questions in every category for the longest game", () => {
    for (const { id } of CATEGORIES) {
      expect(questionsIn(QUESTIONS, id).length).toBeGreaterThanOrEqual(
        Math.max(...QUESTION_COUNTS),
      );
    }
  });
});
