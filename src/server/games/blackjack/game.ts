import type {
  BlackjackPhase,
  Card,
  Hand,
  HandResult,
  Move,
  Outcome,
} from "../../../shared/games/blackjack";
import { BET, handValue } from "../../../shared/games/blackjack";
import type { PlayerScore } from "../../../shared/protocol";

// The running game, as the room stores it.
export type Game = {
  kind: "blackjack";
  phase: BlackjackPhase | "results";
  rounds: number;
  // Ms each round's play lasts.
  timeLimit: number;
  // From 0.
  round: number;
  // When this round's play ends, in ms since the epoch.
  deadline: number;
  // When the current phase ends; the alarm is set for it.
  endsAt: number;
  // Players at start, in join order, with their chips as score. Only they play (D20).
  players: PlayerScore[];
  // This round's cards left to draw, drawn from the end.
  shoe: Card[];
  // The dealer's cards; the second stays hidden until the dealer's turn.
  dealer: Card[];
  // Player id to hand, for every player in the game.
  hands: Record<string, Hand>;
  // Set on the dealer's turn; players out of chips are missing.
  results: Record<string, HandResult> | null;
};

// An ace and a ten-value card as the first two cards.
export function isBlackjack(cards: readonly Card[]): boolean {
  return cards.length === 2 && handValue(cards).total === 21;
}

// A new round's hand for a player with `chips`: BET, or all of it when that's less.
export function newHand(chips: number, draw: () => Card): Hand {
  if (chips <= 0) return { cards: [], bet: 0, status: "out" };
  const cards = [draw(), draw()];
  return { cards, bet: Math.min(BET, chips), status: isBlackjack(cards) ? "blackjack" : "playing" };
}

export function isDone(hand: Hand): boolean {
  return hand.status !== "playing";
}

// Double only on the first two cards, with chips to cover twice the bet.
export function canMove(hand: Hand, move: Move, chips: number): boolean {
  if (hand.status !== "playing") return false;
  return move !== "double" || (hand.cards.length === 2 && chips >= hand.bet * 2);
}

// Changes the hand in place. A hand over 21 is bust, and one at 21 stands.
export function applyMove(hand: Hand, move: Move, draw: () => Card) {
  if (move === "stand") {
    hand.status = "stood";
    return;
  }
  if (move === "double") hand.bet *= 2;
  hand.cards.push(draw());
  const { total } = handValue(hand.cards);
  if (total > 21) hand.status = "bust";
  else if (total === 21 || move === "double") hand.status = "stood";
}

// The dealer draws to 17 and stands on every 17, soft ones included.
export function dealerPlays(cards: Card[], draw: () => Card) {
  while (handValue(cards).total < 17) cards.push(draw());
}

// How a finished hand did against the dealer's; null for a player out of chips.
export function handResult(hand: Hand, dealer: readonly Card[]): HandResult | null {
  if (hand.status === "out") return null;
  const outcome = handOutcome(hand, dealer);
  return { outcome, change: payout(outcome, hand.bet) };
}

function handOutcome(hand: Hand, dealer: readonly Card[]): Outcome {
  if (hand.status === "bust") return "lose";
  const natural = hand.status === "blackjack";
  if (isBlackjack(dealer)) return natural ? "push" : "lose";
  if (natural) return "blackjack";
  const own = handValue(hand.cards).total;
  const theirs = handValue(dealer).total;
  if (theirs > 21 || own > theirs) return "win";
  return own === theirs ? "push" : "lose";
}

// Chips won: 1:1 for a win, 3:2 for a blackjack, rounded down.
export function payout(outcome: Outcome, bet: number): number {
  if (outcome === "win") return bet;
  if (outcome === "blackjack") return Math.floor((bet * 3) / 2);
  return outcome === "push" ? 0 : -bet;
}
