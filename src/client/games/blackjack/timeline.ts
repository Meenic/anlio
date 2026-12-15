import type { Hand, TableMessage } from "../../../shared/games/blackjack";
import {
  dealTiming,
  dealerTiming,
  DRAW_MS,
  FLIGHT_MS,
  FLIP_START,
  FLIP_MS,
  NATURAL_MS,
  RESULT_MS,
} from "../../../shared/games/blackjack-timing";
import type { Phase, Player } from "../../../shared/protocol";
import { SLIDE_MS } from "./sounds";

export type TimedTable = TableMessage & { endsAt: number };
export type Snapshot = {
  table: TimedTable;
  received: number;
  quietUntil: number;
  draws: Record<string, number>;
};

const phaseOrder = { betting: 0, dealing: 1, play: 2, dealer: 3 };

export function receiveTable(
  last: Snapshot | null,
  msg: TableMessage,
  now: number,
  joining: boolean,
): Snapshot {
  const prev = joining ? null : last?.table;
  const sameRound = prev?.round === msg.round;
  const samePhase = sameRound && prev.phase === msg.phase;
  // Only a fresh connection or a new game can go backwards.
  if (
    last &&
    prev &&
    (msg.round < prev.round ||
      (sameRound && phaseOrder[msg.phase] < phaseOrder[prev.phase]) ||
      (samePhase && msg.timeLeft > prev.timeLeft))
  )
    return last;
  const endsAt = Math.min(now + msg.timeLeft, samePhase ? prev.endsAt : Infinity);
  const draws = samePhase ? { ...last?.draws } : {};
  if (sameRound && prev.phase === "play" && (msg.phase === "play" || msg.phase === "dealer")) {
    for (const [id, hand] of Object.entries(msg.hands)) {
      if (hand.cards.length > prev.hands[id]?.cards.length) draws[id] = now;
    }
  }
  return {
    table: { ...msg, endsAt },
    received: now,
    quietUntil: joining ? now : (last?.quietUntil ?? -Infinity),
    draws,
  };
}

export type Flight = { seat: string; index: number; elapsed: number };
export type Frame = {
  table: TimedTable;
  quietUntil: number;
  next: number;
  flights: Flight[];
  slides: Record<string, number>;
  hidden: boolean;
  flip?: "back" | "face";
  moving: Set<string>;
  paying: boolean;
  seconds: number;
};

// Compare against the phase clock. A late frame skips everything already over.
export function frameAt(snapshot: Snapshot, now: number, resumed = -Infinity): Frame {
  const { table, draws } = snapshot;
  const start = table.endsAt - table.timeLimit;
  const elapsed = now - start;
  const quiet = Math.max(snapshot.quietUntil, resumed);
  const frame: Frame = {
    table,
    quietUntil: quiet,
    next: Infinity,
    flights: [],
    slides: {},
    hidden: table.phase === "play",
    moving: new Set(),
    paying: false,
    seconds: 0,
  };
  function reached(ms: number) {
    if (elapsed >= ms) return true;
    frame.next = Math.min(frame.next, start + ms);
    return false;
  }
  function flight(seat: string, index: number, at: number) {
    if (!reached(at)) return false;
    // Count the slide even when a returning player skips the flight.
    if (reached(at + FLIGHT_MS - SLIDE_MS)) frame.slides[seat] = index + 1;
    if (reached(at + FLIGHT_MS)) return true;
    if (start + at > quiet) frame.flights.push({ seat, index, elapsed: elapsed - at });
    return false;
  }
  if (table.phase === "betting") return frame;
  if (table.phase === "dealing") {
    const bettors = Object.keys(table.bets).length;
    const timing = dealTiming(bettors);
    const hands: Record<string, Hand> = {};
    let position = 0;
    for (const [id, hand] of Object.entries(table.hands)) {
      if (!hand.bet) {
        hands[id] = hand;
        continue;
      }
      const second = timing.start(position + bettors + 1);
      const firstDown = flight(id, 0, timing.start(position++));
      const bothDown = flight(id, 1, second);
      hands[id] = bothDown
        ? hand
        : { ...hand, cards: firstDown ? hand.cards.slice(0, 1) : [], status: "playing" };
      if (
        bothDown &&
        hand.status === "blackjack" &&
        start + second + FLIGHT_MS > quiet &&
        !reached(second + FLIGHT_MS + NATURAL_MS)
      )
        frame.moving.add(id);
    }
    const up = flight("dealer", 0, timing.start(bettors));
    frame.hidden = flight("dealer", 1, timing.start(2 * bettors + 1));
    frame.table = { ...table, dealer: up ? table.dealer : [], hands };
    return frame;
  }

  for (const [id, at] of Object.entries(draws)) {
    if (at > quiet && table.endsAt - at > 200 && !reached(at - start + 200)) frame.moving.add(id);
  }
  if (table.phase === "play") return frame;

  const { reveal, payout } = dealerTiming(table.dealer.length);
  const faceUp = reached(FLIP_START + FLIP_MS / 2);
  frame.hidden = !faceUp;
  if (reached(FLIP_START) && !reached(reveal) && start + FLIP_START > quiet) {
    frame.flip = faceUp ? "face" : "back";
  }
  let count = faceUp ? 2 : 1;
  for (let i = 2; i < table.dealer.length; i++) {
    if (flight("dealer", i, reveal + (i - 1) * DRAW_MS - FLIGHT_MS)) count++;
  }
  if (!reached(payout)) {
    frame.table = { ...table, dealer: table.dealer.slice(0, count), results: undefined };
  } else {
    frame.paying = start + payout > quiet && !reached(payout + 400);
    frame.seconds = Math.max(0, Math.ceil((table.endsAt - now) / 1000));
    if (frame.seconds) reached(payout + RESULT_MS - (frame.seconds - 1) * 1000);
  }
  return frame;
}

// The dealer table arrives before the state with the settled balances.
export function visiblePlayers(players: Player[], phase: Phase, table: TimedTable, frame: Frame) {
  if (
    phase !== "dealer" ||
    table.phase !== "dealer" ||
    frame.table.phase !== "dealer" ||
    frame.table.results
  )
    return players;
  return players.map((p) => ({ ...p, score: p.score - (table.results?.[p.id]?.change ?? 0) }));
}
