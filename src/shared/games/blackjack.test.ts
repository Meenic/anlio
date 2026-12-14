import { describe, expect, it } from "vitest";
import { handValue } from "./blackjack";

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
