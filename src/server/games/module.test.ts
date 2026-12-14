import { describe, expect, it } from "vitest";
import { sortScores } from "./module";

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
