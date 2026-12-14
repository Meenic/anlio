import { describe, expect, it } from "vitest";
import { CATEGORIES, QUESTION_COUNTS } from "../../../shared/games/trivia";
import { BANK, questionsIn } from "./bank";
import { hardCount } from "./game";

const QUESTION_MAX_LENGTH = 120;
const ANSWER_MAX_LENGTH = 75;
const ALL = Object.values(BANK).flat();
// Each language version of each question, named like "games-012 tr".
const TEXTS = ALL.flatMap(({ id, en, tr }) => [
  { id: `${id} en`, text: en },
  ...(tr ? [{ id: `${id} tr`, text: tr }] : []),
]);

describe("the question bank", () => {
  it("gives every entry a unique id", () => {
    const ids = ALL.map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("gives every entry a level of normal or hard", () => {
    for (const q of ALL) expect(["normal", "hard"], q.id).toContain(q.level);
  });

  it("gives every language 3 wrong answers, all different from each other and the right one", () => {
    for (const { id, text } of TEXTS) {
      expect(text.wrong, id).toHaveLength(3);
      expect(new Set([text.correct, ...text.wrong]).size, id).toBe(4);
    }
  });

  it("keeps questions and answers within their lengths in every language", () => {
    for (const { id, text } of TEXTS) {
      expect(text.question.trim(), id).not.toBe("");
      expect(text.question.length, id).toBeLessThanOrEqual(QUESTION_MAX_LENGTH);
      for (const answer of [text.correct, ...text.wrong]) {
        expect(answer.trim(), id).not.toBe("");
        expect(answer.length, id).toBeLessThanOrEqual(ANSWER_MAX_LENGTH);
      }
    }
  });

  it("has enough normal and hard questions in every category for the longest game", () => {
    const longest = Math.max(...QUESTION_COUNTS);
    const hard = hardCount(longest);
    for (const id of CATEGORIES) {
      const qs = questionsIn(id);
      expect(qs.filter((q) => q.level === "hard").length, id).toBeGreaterThanOrEqual(hard);
      expect(qs.filter((q) => q.level === "normal").length, id).toBeGreaterThanOrEqual(
        longest - hard,
      );
    }
  });
});

describe("questionsIn", () => {
  it("plays one category's file, or all of them for any", () => {
    expect(questionsIn("games")).toBe(BANK.games);
    expect(questionsIn("any")).toHaveLength(ALL.length);
  });
});
