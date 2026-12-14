import { type Card, RANKS, SUITS } from "../../../shared/games/blackjack";

// Decks in each round's shoe.
export const DECKS = 2;

const SPAN = 2 ** 32;

// A random whole number from 0 to n - 1. Values past the last whole multiple of n
// are drawn again, so every result is equally likely. `next` is for tests.
export function randomInt(n: number, next: () => number = randomUint32): number {
  const limit = SPAN - (SPAN % n);
  for (;;) {
    const value = next();
    if (value < limit) return value % n;
  }
}

// `decks` full decks, shuffled with Fisher–Yates.
export function newShoe(decks = DECKS, random: (n: number) => number = randomInt): Card[] {
  const shoe: Card[] = [];
  for (let d = 0; d < decks; d++) {
    for (const suit of SUITS) for (const rank of RANKS) shoe.push(`${rank}${suit}`);
  }
  for (let i = shoe.length - 1; i > 0; i--) {
    const j = random(i + 1);
    [shoe[i], shoe[j]] = [shoe[j], shoe[i]];
  }
  return shoe;
}

function randomUint32(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0];
}
