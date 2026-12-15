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
  it("chooses the payout from the visible table, including a neutral return", () => {
    expect(blackjackSound(table, "ana")).toBe("win");
    expect(blackjackSound(table, "bo")).toBe("wrong");
    expect(blackjackSound(table, "cy")).toBe("push");
  });

  it("stays quiet for a player with no result and during play", () => {
    expect(blackjackSound(table, "dee")).toBeNull();
    expect(blackjackSound({ ...table, phase: "play", results: undefined }, "ana")).toBeNull();
    expect(blackjackSound(null, "ana")).toBeNull();
  });
});
