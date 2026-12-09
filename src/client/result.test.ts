import { describe, expect, it } from "vitest";
import type { RevealMessage } from "../shared/protocol";
import { revealResult } from "./result";

const reveal: RevealMessage = {
  type: "reveal",
  correct: 2,
  scores: [],
  answersByPlayer: { ana: 2, bo: 0, cy: 3 },
  pointsByPlayer: { ana: 800, bo: 0, cy: 0 },
};

describe("revealResult", () => {
  it("is right for the correct choice", () => {
    expect(revealResult(reveal, "ana")).toBe("right");
  });

  it("is wrong for any other choice", () => {
    expect(revealResult(reveal, "bo")).toBe("wrong");
    expect(revealResult(reveal, "cy")).toBe("wrong");
  });

  it("is time's up without an answer", () => {
    expect(revealResult(reveal, "dee")).toBe("timeUp");
  });

  it("treats choice 0 as an answer", () => {
    expect(revealResult({ ...reveal, correct: 0 }, "bo")).toBe("right");
  });
});
