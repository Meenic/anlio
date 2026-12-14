import {
  type BlackjackIntent,
  type BlackjackSettings,
  type Card,
  DEFAULT_BLACKJACK_SETTINGS,
  MOVES,
  ROUND_COUNTS,
  ROUND_TIMES_MS,
  STARTING_CHIPS,
  type TableMessage,
} from "../../../shared/games/blackjack";
import type { ServerMessage } from "../../../shared/protocol";
import { everyoneDone, type GameModule, resultsMessage } from "../module";
import { newShoe } from "./deck";
import {
  applyMove,
  canMove,
  dealerPlays,
  type Game,
  handResult,
  isBlackjack,
  isDone,
  newHand,
} from "./game";

const DEALER_TIME_MS = 5_000;

export const blackjack: GameModule<Game, BlackjackSettings> = {
  parseSettings(raw) {
    const { rounds, timeLimit } = raw;
    if (!isOneOf(rounds, ROUND_COUNTS) || !isOneOf(timeLimit, ROUND_TIMES_MS)) return null;
    return { game: "blackjack", rounds, timeLimit };
  },

  loadSettings(s) {
    const d = DEFAULT_BLACKJACK_SETTINGS;
    return {
      game: "blackjack",
      rounds: isOneOf(s.rounds, ROUND_COUNTS) ? s.rounds : d.rounds,
      timeLimit: isOneOf(s.timeLimit, ROUND_TIMES_MS) ? s.timeLimit : d.timeLimit,
    };
  },

  parseIntent(raw): BlackjackIntent | null {
    if (raw.type !== "move") return null;
    const { round, cardCount, move } = raw;
    if (typeof round !== "number" || !Number.isSafeInteger(round) || round < 0) return null;
    if (typeof cardCount !== "number" || !Number.isSafeInteger(cardCount) || cardCount < 2)
      return null;
    if (!MOVES.some((m) => m === move)) return null;
    return { type: "move", round, cardCount, move: move as BlackjackIntent["move"] };
  },

  start({ rounds, timeLimit }, players, _kv, now) {
    for (const p of players) p.score = STARTING_CHIPS;
    const game: Game = {
      kind: "blackjack",
      phase: "play",
      rounds,
      timeLimit,
      round: 0,
      deadline: 0,
      endsAt: 0,
      players,
      shoe: [],
      dealer: [],
      hands: {},
      results: null,
    };
    // The room drops away seats before a start, so everyone is connected.
    return { game, send: deal(game, 0, now, new Set(players.map((p) => p.id))) };
  },

  act(game, id, intent, now, connected) {
    if (intent.type !== "move" || game.phase !== "play") return null;
    if (intent.round !== game.round || now > game.deadline) return null;
    const hand = game.hands[id];
    if (!hand || hand.cards.length !== intent.cardCount) return null;
    const chips = game.players.find((p) => p.id === id)?.score;
    if (chips === undefined || !canMove(hand, intent.move, chips)) return null;
    applyMove(hand, intent.move, () => draw(game));
    return everyoneDone(game, connected, blackjack.done)
      ? dealerTurn(game, now)
      : [tableMessage(game, now)];
  },

  onAlarm(game, now, connected) {
    if (game.phase === "play") return dealerTurn(game, now);
    if (game.round + 1 < game.rounds) return deal(game, game.round + 1, now, connected);
    game.phase = "results";
    return [resultsMessage(game)];
  },

  onLeave(game, now, connected) {
    if (game.phase === "play" && everyoneDone(game, connected, blackjack.done)) {
      return dealerTurn(game, now);
    }
    return null;
  },

  catchUp(game, now) {
    return [tableMessage(game, now)];
  },

  done(game, id) {
    const hand = game.hands[id];
    return game.phase === "play" && !!hand && isDone(hand);
  },
};

// A fresh shoe and new hands. The dealer peeks: with a blackjack, nobody plays.
function deal(game: Game, round: number, now: number, connected: Set<string>): ServerMessage[] {
  game.phase = "play";
  game.round = round;
  game.shoe = newShoe();
  game.results = null;
  game.dealer = [draw(game), draw(game)];
  game.hands = Object.fromEntries(
    game.players.map((p) => [p.id, newHand(p.score, () => draw(game))]),
  );
  game.deadline = now + game.timeLimit;
  game.endsAt = game.deadline;
  if (isBlackjack(game.dealer) || everyoneDone(game, connected, blackjack.done)) {
    return dealerTurn(game, now);
  }
  return [tableMessage(game, now)];
}

// Hands still playing stand, the dealer plays and the bets are paid.
function dealerTurn(game: Game, now: number): ServerMessage[] {
  for (const hand of Object.values(game.hands)) {
    if (hand.status === "playing") hand.status = "stood";
  }
  dealerPlays(game.dealer, () => draw(game));
  const results: Game["results"] = {};
  for (const player of game.players) {
    const result = game.hands[player.id] && handResult(game.hands[player.id], game.dealer);
    if (!result) continue;
    results[player.id] = result;
    player.score += result.change;
  }
  game.results = results;
  game.phase = "dealer";
  game.endsAt = now + DEALER_TIME_MS;
  return [tableMessage(game, now)];
}

// The dealer's second card only from the dealer's turn.
export function tableMessage(game: Game, now: number): TableMessage {
  const dealerTurn = game.phase !== "play";
  return {
    type: "table",
    round: game.round,
    total: game.rounds,
    timeLimit: game.timeLimit,
    timeLeft: Math.max(game.deadline - now, 0),
    dealer: dealerTurn ? game.dealer : game.dealer.slice(0, 1),
    hands: game.hands,
    ...(dealerTurn && game.results && { results: game.results }),
  };
}

// A new shoe if this one runs out.
function draw(game: Game): Card {
  if (game.shoe.length === 0) game.shoe = newShoe();
  return game.shoe.pop()!;
}

function isOneOf(value: unknown, list: readonly number[]): value is number {
  return typeof value === "number" && list.includes(value);
}
