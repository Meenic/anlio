import { describe, expect, it, vi } from "vitest";
import type { TableMessage } from "../../../shared/games/blackjack";
import { actionPending } from "./state";

vi.mock("../../sound", () => ({ playSound: vi.fn() }));

const hit = { type: "move", round: 0, cardCount: 2, move: "hit" } as const;
const table: TableMessage = {
  type: "table",
  phase: "play",
  round: 0,
  total: 5,
  timeLimit: 10_000,
  timeLeft: 8_000,
  dealer: ["5H"],
  bets: { ana: 100, bo: 100 },
  hands: {
    ana: { cards: ["4D", "2S"], bet: 100, status: "playing" },
    bo: { cards: ["AH", "AD"], bet: 100, status: "playing" },
  },
};

describe("actionPending", () => {
  it("waits for our own confirmation or the deal, even when someone else bets", () => {
    const bet = { type: "bet", round: 0, amount: 50 } as const;
    const open = {
      type: "table",
      phase: "betting",
      round: 0,
      total: 5,
      timeLimit: 12_000,
      timeLeft: 9_000,
      bets: { ana: 100 },
      previousBets: {},
    } as const;
    expect(actionPending(open, "bo", bet)).toBe(true);
    expect(actionPending({ ...open, bets: { bo: 50 } }, "bo", bet)).toBe(false);
    expect(actionPending(table, "bo", bet)).toBe(false);
    expect(actionPending({ ...open, round: 1 }, "bo", bet)).toBe(false);
  });
  it("keeps Bo locked through a repeated table and Ana's stand until Bo's hit arrives", () => {
    const t = structuredClone(table);
    expect(actionPending(t, "bo", hit)).toBe(true);
    t.hands.ana.status = "stood";
    expect(actionPending(t, "bo", hit)).toBe(true);
    t.hands.bo.cards.push("KC");
    expect(actionPending(t, "bo", hit)).toBe(false);
  });

  it("clears on a stand or another round even with the same card count", () => {
    const t = structuredClone(table);
    t.hands.bo.status = "stood";
    expect(actionPending(t, "bo", { ...hit, move: "stand" })).toBe(false);
    expect(actionPending({ ...table, round: 1 }, "bo", hit)).toBe(false);
  });
});
