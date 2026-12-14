import { describe, expect, it } from "vitest";
import type { RevealMessage } from "../../../shared/games/trivia";
import type { Player } from "../../../shared/protocol";
import { pickersByOption, revealResult } from "./result";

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

const player = (id: string): Player => ({
  id,
  name: id,
  isHost: false,
  watching: false,
  away: false,
  answered: false,
  score: 0,
  colour: 0,
});

const ids = (lists: Player[][]) => lists.map((list) => list.map((p) => p.id));

describe("pickersByOption", () => {
  it("puts each player on their choice", () => {
    const players = ["ana", "bo", "cy", "dee"].map(player);
    expect(ids(pickersByOption(reveal, players, 4))).toEqual([["bo"], [], ["ana"], ["cy"]]);
  });

  it("puts the most points first, ties in seat order", () => {
    const players = ["ana", "bo", "cy", "dee"].map(player);
    const allOnTwo: RevealMessage = {
      ...reveal,
      answersByPlayer: { ana: 2, bo: 2, cy: 2, dee: 2 },
      pointsByPlayer: { ana: 600, bo: 0, cy: 900, dee: 0 },
    };
    expect(ids(pickersByOption(allOnTwo, players, 4))[2]).toEqual(["cy", "ana", "bo", "dee"]);
  });

  it("skips ids without a seat", () => {
    const players = ["bo", "cy"].map(player);
    expect(ids(pickersByOption(reveal, players, 4))).toEqual([["bo"], [], [], ["cy"]]);
  });
});
