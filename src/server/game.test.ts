import { describe, expect, it } from "vitest";
import { CATEGORIES, DIFFICULTIES, QUESTION_COUNTS } from "../shared/protocol";
import { BROAD_CATEGORIES } from "./broad";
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
    const picked = pickQuestions(source, 3, "mixed");
    expect(picked).toHaveLength(3);
    expect(new Set(picked.map((q) => q.text)).size).toBe(3);
    for (const q of picked) {
      const i = Number(q.text.slice(1));
      expect(q.options.toSorted()).toEqual([`right${i}`, `wrong${i}a`, `wrong${i}b`, `wrong${i}c`]);
      expect(q.options[q.correct]).toBe(`right${i}`);
    }
  });

  it("picks all of them when there are fewer than asked", () => {
    expect(pickQuestions(source, 20, "mixed")).toHaveLength(5);
  });

  // 2 easy, 3 medium and 4 hard; each question's text is its level.
  const levels: SourceQuestion[] = [
    ...Array<string>(2).fill("easy"),
    ...Array<string>(3).fill("medium"),
    ...Array<string>(4).fill("hard"),
  ].map((difficulty) => ({
    category: "Test",
    difficulty,
    question: difficulty,
    correct: "a",
    incorrect: ["b", "c", "d"],
  }));
  const count = (qs: { text: string }[], level: string) =>
    qs.filter((q) => q.text === level).length;

  it("picks only easy questions on easy when there are enough", () => {
    const picked = pickQuestions(levels, 2, "easy");
    expect(count(picked, "easy")).toBe(2);
  });

  it("tops up with medium questions on easy, never hard ones", () => {
    const picked = pickQuestions(levels, 4, "easy");
    expect(count(picked, "easy")).toBe(2);
    expect(count(picked, "medium")).toBe(2);
    expect(pickQuestions(levels, 20, "easy")).toHaveLength(5);
    expect(count(pickQuestions(levels, 20, "easy"), "hard")).toBe(0);
  });

  it("picks from every level on mixed", () => {
    expect(count(pickQuestions(levels, 20, "mixed"), "hard")).toBe(4);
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

  it("keeps every question for any category on mixed", () => {
    expect(questionsIn(source, "any", "mixed")).toHaveLength(5);
  });

  it("keeps only the broad categories for any category on easy", () => {
    expect(texts(questionsIn(source, "any", "easy"))).toEqual([
      "Geography",
      "History",
      "Mythology",
    ]);
  });

  it("keeps only the group's categories at either difficulty", () => {
    for (const { id: difficulty } of DIFFICULTIES) {
      expect(texts(questionsIn(source, "history", difficulty))).toEqual(["History", "Mythology"]);
      expect(texts(questionsIn(source, "screen", difficulty))).toEqual(["Entertainment: Film"]);
      expect(questionsIn(source, "games", difficulty)).toEqual([]);
    }
  });

  it("maps every group to categories in the question file", () => {
    const inFile = new Set(QUESTIONS.map((q) => q.category));
    for (const names of Object.values(CATEGORY_SOURCES)) {
      for (const name of names) expect(inFile).toContain(name);
    }
    for (const name of BROAD_CATEGORIES) expect(inFile).toContain(name);
  });

  it("plays only easy questions on easy with any category", () => {
    const easy = new Set(QUESTIONS.filter((q) => q.difficulty === "easy").map((q) => q.question));
    const longest = Math.max(...QUESTION_COUNTS);
    const picked = pickQuestions(questionsIn(QUESTIONS, "any", "easy"), longest, "easy");
    for (const q of picked) expect(easy).toContain(q.text);
  });

  it("has enough questions in every category and difficulty for the longest game", () => {
    const longest = Math.max(...QUESTION_COUNTS);
    for (const { id } of CATEGORIES) {
      for (const { id: difficulty } of DIFFICULTIES) {
        const picked = pickQuestions(questionsIn(QUESTIONS, id, difficulty), longest, difficulty);
        expect(picked, `${id}, ${difficulty}`).toHaveLength(longest);
      }
    }
  });
});
