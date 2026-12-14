import { describe, expect, it, vi } from "vitest";
import type { TableMessage } from "../../../shared/games/blackjack";
import { movePending } from "./state";

vi.mock("../../sound", () => ({ playSound: vi.fn() }));

const hit = { type: "move", round: 0, cardCount: 2, move: "hit" } as const;
const table: TableMessage = {
  type: "table",
  round: 0,
  total: 5,
  timeLimit: 10_000,
  timeLeft: 8_000,
  dealer: ["5H"],
  hands: {
    ana: { cards: ["4D", "2S"], bet: 100, status: "playing" },
    bo: { cards: ["AH", "AD"], bet: 100, status: "playing" },
  },
};

describe("movePending", () => {
  it("keeps Bo locked through a repeated table and Ana's stand until Bo's hit arrives", () => {
    const t = structuredClone(table);
    expect(movePending(t, "bo", hit)).toBe(true);
    t.hands.ana.status = "stood";
    expect(movePending(t, "bo", hit)).toBe(true);
    t.hands.bo.cards.push("KC");
    expect(movePending(t, "bo", hit)).toBe(false);
  });

  it("clears on a stand or another round even with the same card count", () => {
    const t = structuredClone(table);
    t.hands.bo.status = "stood";
    expect(movePending(t, "bo", { ...hit, move: "stand" })).toBe(false);
    expect(movePending({ ...table, round: 1 }, "bo", hit)).toBe(false);
  });
});
