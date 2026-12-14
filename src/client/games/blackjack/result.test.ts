import { describe, expect, it } from "vitest";
import type { TableMessage } from "../../../shared/games/blackjack";
import { blackjackSound } from "./result";

const table: TableMessage = {
  type: "table",
  round: 0,
  total: 10,
  timeLimit: 20_000,
  timeLeft: 0,
  dealer: ["10S", "7H"],
  hands: {},
  results: {
    ana: { outcome: "win", change: 100 },
    bo: { outcome: "lose", change: -200 },
    cy: { outcome: "push", change: 0 },
  },
};

describe("blackjackSound", () => {
  it("plays right for a win and wrong for a loss on the dealer's turn", () => {
    expect(blackjackSound("dealer", table, "ana")).toBe("right");
    expect(blackjackSound("dealer", table, "bo")).toBe("wrong");
  });

  it("stays quiet for a push, a player with no result and during play", () => {
    expect(blackjackSound("dealer", table, "cy")).toBeNull();
    expect(blackjackSound("dealer", table, "dee")).toBeNull();
    expect(blackjackSound("play", table, "ana")).toBeNull();
    expect(blackjackSound("dealer", null, "ana")).toBeNull();
  });
});
