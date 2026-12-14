// The host's choices, in the lobby's order.
export const ROUND_COUNTS = [5, 10, 15, 20];
export const ROUND_TIMES_MS = [10_000, 15_000, 20_000, 30_000];
// Every player starts each game with these chips, and bets BET a hand.
export const STARTING_CHIPS = 1_000;
export const BET = 100;

export const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"] as const;
// Spades, hearts, diamonds, clubs.
export const SUITS = ["S", "H", "D", "C"] as const;
export const MOVES = ["hit", "stand", "double"] as const;

export type Rank = (typeof RANKS)[number];
export type Suit = (typeof SUITS)[number];
// Rank then suit, such as "10H" or "AS".
export type Card = `${Rank}${Suit}`;
export type Move = (typeof MOVES)[number];

// "play": everyone plays their hand at once. "dealer": the dealer's cards and the payouts.
export type BlackjackPhase = "play" | "dealer";

// `timeLimit` is the ms each round's play lasts.
export type BlackjackSettings = { game: "blackjack"; rounds: number; timeLimit: number };

export const DEFAULT_BLACKJACK_SETTINGS: BlackjackSettings = {
  game: "blackjack",
  rounds: 10,
  timeLimit: 20_000,
};

// `round` is the round the player saw, so a move from an earlier one is ignored.
export type BlackjackIntent = { type: "move"; round: number; move: Move };

// "playing" until the player is done. "out": no chips left, so no hand.
export type HandStatus = "playing" | "stood" | "bust" | "blackjack" | "out";

// A doubled hand has twice the bet.
export type Hand = { cards: Card[]; bet: number; status: HandStatus };

export type Outcome = "win" | "blackjack" | "push" | "lose";

// `change` is the chips won, below 0 for a loss.
export type HandResult = { outcome: Outcome; change: number };

// The whole table, sent to everyone on each change.
export type TableMessage = {
  type: "table";
  // From 0.
  round: number;
  // Rounds in this game.
  total: number;
  // The game's ms per round.
  timeLimit: number;
  // Ms of play left when the server sent it.
  timeLeft: number;
  // Only the face-up card until the dealer's turn, then all of them.
  dealer: Card[];
  // Player id to hand, for every player in the game.
  hands: Record<string, Hand>;
  // On the dealer's turn: player id to result. Players out of chips are missing.
  results?: Record<string, HandResult>;
};

export type BlackjackMessage = TableMessage;

// The hand's best total, and whether an ace in it counts 11.
export function handValue(cards: readonly Card[]): { total: number; soft: boolean } {
  let total = 0;
  let aces = false;
  for (const card of cards) {
    const rank = card.slice(0, -1);
    if (rank === "A") aces = true;
    total += rank === "A" ? 1 : ["J", "Q", "K"].includes(rank) ? 10 : Number(rank);
  }
  return aces && total + 10 <= 21 ? { total: total + 10, soft: true } : { total, soft: false };
}
