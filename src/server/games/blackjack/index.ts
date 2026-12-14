import {
  BETTING_MS,
  type BlackjackIntent,
  type BlackjackSettings,
  type Card,
  DEFAULT_BLACKJACK_SETTINGS,
  type Move,
  MOVES,
  ROUND_COUNTS,
  ROUND_TIMES_MS,
  STARTING_CHIPS,
  type TableMessage,
  validBet,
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
    const { round, amount, cardCount, move } = raw;
    if (typeof round !== "number" || !Number.isSafeInteger(round) || round < 0) return null;
    if (raw.type === "bet") {
      if (typeof amount !== "number" || !Number.isSafeInteger(amount) || amount <= 0) return null;
      return { type: "bet", round, amount };
    }
    if (raw.type !== "move") return null;
    if (typeof cardCount !== "number" || !Number.isSafeInteger(cardCount) || cardCount < 2)
      return null;
    if (!MOVES.some((m) => m === move)) return null;
    return { type: "move", round, cardCount, move: move as Move };
  },

  start({ rounds, timeLimit }, players, _kv, now) {
    for (const p of players) p.score = STARTING_CHIPS;
    const game: Game = {
      kind: "blackjack",
      phase: "betting",
      rounds,
      timeLimit,
      round: 0,
      endsAt: now + BETTING_MS,
      bets: {},
      previousBets: {},
      players,
      shoe: [],
      dealer: [],
      hands: {},
      results: null,
    };
    return { game, send: [tableMessage(game, now)] };
  },

  act(game, id, intent, now, connected) {
    if (intent.type !== "move" && intent.type !== "bet") return null;
    if (intent.round !== game.round || now > game.endsAt) return null;
    const chips = game.players.find((p) => p.id === id)?.score;
    if (chips === undefined) return null;
    if (intent.type === "bet") {
      if (game.phase !== "betting" || game.bets[id] || !validBet(intent.amount, chips)) return null;
      game.bets[id] = intent.amount;
      return everyoneDone(game, connected, blackjack.done)
        ? deal(game, now, connected)
        : [tableMessage(game, now)];
    }
    if (game.phase !== "play") return null;
    const hand = game.hands[id];
    if (!hand || hand.cards.length !== intent.cardCount) return null;
    if (!canMove(hand, intent.move, chips)) return null;
    applyMove(hand, intent.move, () => draw(game));
    return everyoneDone(game, connected, blackjack.done)
      ? dealerTurn(game, now)
      : [tableMessage(game, now)];
  },

  onAlarm(game, now, connected) {
    if (game.phase === "betting" && Object.keys(game.bets).length)
      return deal(game, now, connected);
    if (game.phase === "play") return dealerTurn(game, now);
    if (game.round + 1 >= game.rounds || game.players.every((p) => p.score === 0)) {
      game.phase = "results";
      return [resultsMessage(game)];
    }
    game.phase = "betting";
    game.round++;
    game.endsAt = now + BETTING_MS;
    game.previousBets = { ...game.previousBets, ...game.bets };
    game.bets = {};
    game.hands = {};
    game.dealer = [];
    game.shoe = [];
    game.results = null;
    return [tableMessage(game, now)];
  },

  onLeave(game, now, connected) {
    if (!everyoneDone(game, connected, blackjack.done)) return null;
    if (game.phase === "betting" && Object.keys(game.bets).length)
      return deal(game, now, connected);
    if (game.phase === "play") return dealerTurn(game, now);
    return null;
  },

  catchUp(game, now) {
    return [tableMessage(game, now)];
  },

  done(game, id) {
    if (game.phase === "betting")
      return !!game.bets[id] || game.players.some((p) => p.id === id && p.score === 0);
    const hand = game.hands[id];
    return game.phase === "play" && !!hand && isDone(hand);
  },
};

// A fresh shoe and new hands. The dealer peeks: with a blackjack, nobody plays.
function deal(game: Game, now: number, connected: Set<string>): ServerMessage[] {
  game.phase = "play";
  game.shoe = newShoe();
  game.dealer = [draw(game), draw(game)];
  game.hands = Object.fromEntries(
    game.players.map((p) => [p.id, newHand(p.score, game.bets[p.id], () => draw(game))]),
  );
  game.endsAt = now + game.timeLimit;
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
  const table = {
    type: "table" as const,
    round: game.round,
    total: game.rounds,
    timeLeft: Math.max(game.endsAt - now, 0),
    bets: game.bets ?? {},
  };
  if (game.phase === "betting") {
    return {
      ...table,
      phase: "betting",
      timeLimit: BETTING_MS,
      previousBets: game.previousBets,
    };
  }
  const dealerTurn = game.phase === "dealer";
  return {
    ...table,
    phase: dealerTurn ? "dealer" : "play",
    timeLimit: dealerTurn ? DEALER_TIME_MS : game.timeLimit,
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
