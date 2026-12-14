import { describe, expect, it } from "vitest";
import { handValue, validBet } from "./blackjack";

describe("validBet", () => {
  it("allows steps of ten and the exact balance, up to 500", () => {
    expect(Array.from({ length: 40 }, (_, i) => i).filter((n) => validBet(n, 37))).toEqual([
      10, 20, 30, 37,
    ]);
    expect(validBet(3, 3)).toBe(true);
    expect(validBet(0, 0)).toBe(false);
    expect(validBet(500, 505)).toBe(true);
    expect(validBet(505, 505)).toBe(false);
    expect(validBet(510, 1000)).toBe(false);
    expect(validBet(10.5, 10.5)).toBe(false);
  });
});

describe("handValue", () => {
  it("counts number cards at face value and pictures as 10", () => {
    expect(handValue(["2S", "9H"])).toEqual({ total: 11, soft: false });
    expect(handValue(["JS", "QH", "KD"])).toEqual({ total: 30, soft: false });
    expect(handValue(["10C", "7D"])).toEqual({ total: 17, soft: false });
  });

  it("counts an ace as 11 while that stays at 21 or under", () => {
    expect(handValue(["AS", "6H"])).toEqual({ total: 17, soft: true });
    expect(handValue(["AS", "KH"])).toEqual({ total: 21, soft: true });
    expect(handValue(["AS", "AH"])).toEqual({ total: 12, soft: true });
  });

  it("counts aces as 1 when 11 would go over", () => {
    expect(handValue(["AS", "6H", "10D"])).toEqual({ total: 17, soft: false });
    expect(handValue(["AS", "AH", "AD", "AC", "KS"])).toEqual({ total: 14, soft: false });
    expect(handValue(["AS", "AH", "9D"])).toEqual({ total: 21, soft: true });
  });
});
