import { describe, expect, it } from "vitest";
import { RANKS, SUITS } from "../../../shared/games/blackjack";
import { DECKS, newShoe, randomInt } from "./deck";

describe("newShoe", () => {
  it("holds every card once per deck", () => {
    const shoe = newShoe();
    expect(shoe).toHaveLength(52 * DECKS);
    for (const suit of SUITS) {
      for (const rank of RANKS) {
        expect(shoe.filter((c) => c === `${rank}${suit}`)).toHaveLength(DECKS);
      }
    }
  });

  it("swaps each card with one the random number picks", () => {
    // Each card picking itself leaves the deck in order.
    const inOrder = newShoe(1, (n) => n - 1);
    expect(inOrder.slice(0, 3)).toEqual(["AS", "2S", "3S"]);
    // Picking the first card each time moves it to the bottom.
    const rotated = newShoe(1, () => 0);
    expect(rotated[0]).toBe("2S");
    expect(rotated.at(-1)).toBe("AS");
  });
});

describe("randomInt", () => {
  it("draws again past the last whole multiple, so no value comes up more often", () => {
    // 2^32 is 1 over a multiple of 3, so only 4,294,967,295 is drawn again.
    const values = [4_294_967_295, 7];
    expect(randomInt(3, () => values.shift()!)).toBe(1);
    expect(values).toHaveLength(0);
  });

  it("stays in range with crypto's numbers", () => {
    for (let i = 0; i < 1_000; i++) {
      const n = randomInt(52);
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThan(52);
    }
  });
});
