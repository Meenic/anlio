import type {
  BlackjackPhase,
  Card,
  Hand,
  HandResult,
  Move,
  Outcome,
} from "../../../shared/games/blackjack";
import { handValue } from "../../../shared/games/blackjack";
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
  // Opening stakes, unchanged by Double.
  bets: Record<string, number>;
  previousBets: Record<string, number>;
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

export function dealHands(players: Game["players"], bets: Game["bets"], draw: () => Card) {
  const hands: Game["hands"] = {};
  const dealer: Card[] = [];
  for (const { id, score } of players) {
    const bet = bets[id] ?? 0;
    hands[id] = { bet, cards: [], status: bet ? "playing" : score ? "skipped" : "out" };
  }
  for (let pass = 0; pass < 2; pass++) {
    for (const { id } of players) {
      const hand = hands[id];
      if (hand.bet) hand.cards.push(draw());
    }
    dealer.push(draw());
  }
  for (const hand of Object.values(hands)) {
    if (isBlackjack(hand.cards)) hand.status = "blackjack";
  }
  return { hands, dealer };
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

// Only players who placed a bet settle.
export function handResult(hand: Hand, dealer: readonly Card[]): HandResult | null {
  if (hand.status === "out" || hand.status === "skipped") return null;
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
