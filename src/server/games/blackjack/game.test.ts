import { describe, expect, it } from "vitest";
import { type Card, type Hand, handValue } from "../../../shared/games/blackjack";
import {
  applyMove,
  canMove,
  dealerPlays,
  handResult,
  isBlackjack,
  isDone,
  dealHands,
  payout,
} from "./game";

// Draws the given cards in order.
function drawing(...cards: Card[]) {
  return () => {
    const card = cards.shift();
    if (!card) throw new Error("no cards left");
    return card;
  };
}

const hand = (cards: Card[], status: Hand["status"] = "playing", bet = 100): Hand => ({
  cards,
  bet,
  status,
});

describe("isBlackjack", () => {
  it("is an ace and a ten-value card as the first two cards", () => {
    expect(isBlackjack(["AS", "QH"])).toBe(true);
    expect(isBlackjack(["10D", "AC"])).toBe(true);
    expect(isBlackjack(["7S", "7H", "7D"])).toBe(false);
    expect(isBlackjack(["AS", "9H"])).toBe(false);
  });
});

describe("dealHands", () => {
  it("deals two passes in seat order, skipping missed bets and empty balances", () => {
    const players = [
      { id: "a", score: 1000 },
      { id: "b", score: 50 },
      { id: "c", score: 0 },
      { id: "d", score: 100 },
    ].map((p) => ({ ...p, name: p.id }));
    const game = dealHands(
      players,
      { d: 100, a: 150 },
      drawing("5S", "AS", "4C", "9H", "KH", "4C"),
    );
    expect(game.hands).toEqual({
      a: hand(["5S", "9H"], "playing", 150),
      b: hand([], "skipped", 0),
      c: hand([], "out", 0),
      d: hand(["AS", "KH"], "blackjack"),
    });
    expect(game.dealer).toEqual(["4C", "4C"]);
    expect(handResult(game.hands.b, game.dealer)).toBeNull();
  });
});

describe("moves", () => {
  it("hits until the hand goes bust", () => {
    const h = hand(["10S", "4H"]);
    applyMove(h, "hit", drawing("5D"));
    expect(h).toEqual(hand(["10S", "4H", "5D"]));
    applyMove(h, "hit", drawing("3C"));
    expect(h.status).toBe("bust");
  });

  it("stands by itself at 21", () => {
    const h = hand(["10S", "4H"]);
    applyMove(h, "hit", drawing("7D"));
    expect(h.status).toBe("stood");
  });

  it("doubles the bet, draws one card and stands", () => {
    const h = hand(["5S", "6H"]);
    applyMove(h, "double", drawing("2D"));
    expect(h).toEqual(hand(["5S", "6H", "2D"], "stood", 200));
  });

  it("can go bust on a double", () => {
    const h = hand(["9S", "6H"]);
    applyMove(h, "double", drawing("KD"));
    expect(h.status).toBe("bust");
  });

  it("stands", () => {
    const h = hand(["9S", "6H"]);
    applyMove(h, "stand", drawing());
    expect(h.status).toBe("stood");
  });

  it("allows a double only on two cards with the chips for it", () => {
    expect(canMove(hand(["5S", "6H"]), "double", 200)).toBe(true);
    expect(canMove(hand(["5S", "6H"]), "double", 199)).toBe(false);
    expect(canMove(hand(["2S", "3H", "4D"]), "double", 1_000)).toBe(false);
    expect(canMove(hand(["2S", "3H", "4D"]), "hit", 0)).toBe(true);
  });

  it("allows no move once the hand is done", () => {
    for (const status of ["stood", "bust", "blackjack", "out"] as const) {
      expect(canMove(hand(["5S", "6H"], status), "hit", 1_000)).toBe(false);
      expect(canMove(hand(["5S", "6H"], status), "stand", 1_000)).toBe(false);
    }
  });
});

describe("isDone", () => {
  it("is every status but playing", () => {
    expect(isDone(hand(["5S", "6H"]))).toBe(false);
    for (const status of ["stood", "bust", "blackjack", "out"] as const) {
      expect(isDone(hand(["5S", "6H"], status))).toBe(true);
    }
  });
});

describe("dealerPlays", () => {
  it("hits 16", () => {
    const cards: Card[] = ["10S", "6H"];
    dealerPlays(cards, drawing("3D"));
    expect(cards).toEqual(["10S", "6H", "3D"]);
  });

  it("stands on a soft 17", () => {
    const cards: Card[] = ["AS", "6H"];
    dealerPlays(cards, drawing());
    expect(cards).toEqual(["AS", "6H"]);
  });

  it("keeps hitting a soft hand that drops under 17", () => {
    const cards: Card[] = ["AS", "5H"];
    dealerPlays(cards, drawing("KD", "4C"));
    expect(cards).toEqual(["AS", "5H", "KD", "4C"]);
  });

  it("can go bust", () => {
    const cards: Card[] = ["10S", "6H"];
    dealerPlays(cards, drawing("9D"));
    expect(handValue(cards).total).toBe(25);
  });
});

describe("handResult", () => {
  it("pays 1:1 for beating the dealer or the dealer going bust", () => {
    expect(handResult(hand(["10S", "9H"], "stood"), ["10D", "8C"])).toEqual({
      outcome: "win",
      change: 100,
    });
    expect(handResult(hand(["10S", "2H"], "stood"), ["10D", "6C", "9S"])).toEqual({
      outcome: "win",
      change: 100,
    });
  });

  it("loses a bust hand even when the dealer goes bust", () => {
    expect(handResult(hand(["10S", "6H", "9D"], "bust"), ["10D", "6C", "9S"])).toEqual({
      outcome: "lose",
      change: -100,
    });
  });

  it("gives the bet back on a tie", () => {
    expect(handResult(hand(["10S", "8H"], "stood"), ["9D", "9C"])).toEqual({
      outcome: "push",
      change: 0,
    });
  });

  it("loses to a higher dealer hand", () => {
    expect(handResult(hand(["10S", "7H"], "stood"), ["10D", "8C"])?.outcome).toBe("lose");
  });

  it("pays 3:2 for a natural", () => {
    expect(handResult(hand(["AS", "KH"], "blackjack"), ["10D", "8C"])).toEqual({
      outcome: "blackjack",
      change: 150,
    });
  });

  it("ties a natural against the dealer's, and a 21 of three cards loses to it", () => {
    expect(handResult(hand(["AS", "KH"], "blackjack"), ["AD", "QC"])?.outcome).toBe("push");
    expect(handResult(hand(["7S", "7H", "7D"], "stood"), ["AD", "QC"])?.outcome).toBe("lose");
  });

  it("wins or loses a doubled bet twice over", () => {
    expect(handResult(hand(["5S", "6H", "KD"], "stood", 200), ["10D", "8C"])?.change).toBe(200);
    expect(handResult(hand(["5S", "6H", "2D"], "stood", 200), ["10D", "8C"])?.change).toBe(-200);
  });

  it("has no result for a player out of chips", () => {
    expect(handResult({ cards: [], bet: 0, status: "out" }, ["10D", "8C"])).toBeNull();
  });
});

describe("payout", () => {
  it("rounds a 3:2 payout down", () => {
    expect(payout("blackjack", 37)).toBe(55);
    expect(payout("blackjack", 25)).toBe(37);
    expect(payout("blackjack", 50)).toBe(75);
  });
});
