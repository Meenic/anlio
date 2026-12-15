// The host's choices, in the lobby's order.
export const ROUND_COUNTS = [5, 10, 15, 20];
export const ROUND_TIMES_MS = [10_000, 15_000, 20_000, 30_000];
export const STARTING_CHIPS = 1_000;
export const BETTING_MS = 12_000;
export const MAX_BET = 500;

export function validBet(amount: number, chips: number): boolean {
  return (
    Number.isSafeInteger(amount) &&
    amount > 0 &&
    amount <= MAX_BET &&
    amount <= chips &&
    (amount % 10 === 0 || amount === chips)
  );
}

export const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"] as const;
// Spades, hearts, diamonds, clubs.
export const SUITS = ["S", "H", "D", "C"] as const;
export const MOVES = ["hit", "stand", "double"] as const;

export type Rank = (typeof RANKS)[number];
export type Suit = (typeof SUITS)[number];
// Rank then suit, such as "10H" or "AS".
export type Card = `${Rank}${Suit}`;
export type Move = (typeof MOVES)[number];

export type BlackjackPhase = "betting" | "dealing" | "play" | "dealer";

// `timeLimit` is the ms each round's play lasts.
export type BlackjackSettings = { game: "blackjack"; rounds: number; timeLimit: number };

export const DEFAULT_BLACKJACK_SETTINGS: BlackjackSettings = {
  game: "blackjack",
  rounds: 10,
  timeLimit: 20_000,
};

export type BlackjackIntent =
  | { type: "bet"; round: number; amount: number }
  | { type: "move"; round: number; cardCount: number; move: Move };

// "skipped" for one round, "out" for the rest of the game.
export type HandStatus = "playing" | "stood" | "bust" | "blackjack" | "skipped" | "out";

// A doubled hand has twice the bet.
export type Hand = { cards: Card[]; bet: number; status: HandStatus };

export type Outcome = "win" | "blackjack" | "push" | "lose";

// `change` is the chips won, below 0 for a loss.
export type HandResult = { outcome: Outcome; change: number };

// The whole table, sent to everyone on each change.
type Table = {
  type: "table";
  // From 0.
  round: number;
  // Rounds in this game.
  total: number;
  // Duration and time remaining in this phase, in ms.
  timeLimit: number;
  timeLeft: number;
  // Confirmed opening stakes, unchanged by Double.
  bets: Record<string, number>;
};

export type BettingTable = Table & {
  phase: "betting";
  previousBets: Record<string, number>;
};

export type HandTable = Table & {
  phase: "dealing" | "play" | "dealer";
  // Only the face-up card until the dealer's turn, then all of them.
  dealer: Card[];
  // Player id to hand, for every player in the game.
  hands: Record<string, Hand>;
  // On the dealer's turn, only for players with a bet.
  results?: Record<string, HandResult>;
};

export type TableMessage = BettingTable | HandTable;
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
