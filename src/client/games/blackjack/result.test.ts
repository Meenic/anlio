import { describe, expect, it } from "vitest";
import type { TableMessage } from "../../../shared/games/blackjack";
import { blackjackSound } from "./result";

const table: TableMessage = {
  type: "table",
  phase: "dealer",
  round: 0,
  total: 10,
  timeLimit: 20_000,
  timeLeft: 0,
  dealer: ["10S", "7H"],
  bets: { ana: 100, bo: 200, cy: 100 },
  hands: {},
  results: {
    ana: { outcome: "win", change: 100 },
    bo: { outcome: "lose", change: -200 },
    cy: { outcome: "push", change: 0 },
  },
};

describe("blackjackSound", () => {
  it("plays right for a win and wrong for a loss as soon as the table has results", () => {
    expect(blackjackSound(table, "ana")).toBe("right");
    expect(blackjackSound(table, "bo")).toBe("wrong");
  });

  it("stays quiet for a push, a player with no result and during play", () => {
    expect(blackjackSound(table, "cy")).toBeNull();
    expect(blackjackSound(table, "dee")).toBeNull();
    expect(blackjackSound({ ...table, phase: "play", results: undefined }, "ana")).toBeNull();
    expect(blackjackSound(null, "ana")).toBeNull();
  });
});
