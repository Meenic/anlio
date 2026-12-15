import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { BlackjackIntent, Move, TableMessage } from "../../../shared/games/blackjack";
import type { Phase, Player, ServerMessage } from "../../../shared/protocol";
import { playSound } from "../../sound";
import { type Frame, frameAt, receiveTable, type Snapshot, visiblePlayers } from "./timeline";

export type BlackjackState = {
  frame: Frame | null;
  live: boolean;
  // Waiting for our action or for a fresh table after joining.
  waiting: boolean;
  bet: (amount: number) => void;
  move: (move: Move) => void;
};

export function actionPending(table: TableMessage, id: string, sent: BlackjackIntent) {
  if (table.round !== sent.round) return false;
  if (sent.type === "bet") return table.phase === "betting" && !table.bets[id];
  if (table.phase !== "play") return false;
  const hand = table.hands[id];
  return hand?.status === "playing" && hand.cards.length === sent.cardCount;
}

// Blackjack's part of the room: its table and this player's moves.
export function useBlackjack(
  send: (msg: BlackjackIntent) => boolean,
  players: Player[],
  phase: Phase,
) {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [tick, setTick] = useState(0);
  const [resumed, setResumed] = useState(-Infinity);
  const table = snapshot?.table;
  const now = Math.max(tick, snapshot?.received ?? 0, resumed);
  const frame = snapshot && frameAt(snapshot, now, resumed);
  const next = frame?.next ?? Infinity;

  useEffect(() => {
    if (!Number.isFinite(next)) return;
    let request = requestAnimationFrame(draw);
    function draw() {
      const time = performance.now();
      if (time >= next) setTick(time);
      else request = requestAnimationFrame(draw);
    }
    return () => cancelAnimationFrame(request);
  }, [next]);

  useEffect(() => {
    function visibility() {
      if (!document.hidden) setResumed(performance.now());
    }
    document.addEventListener("visibilitychange", visibility);
    return () => document.removeEventListener("visibilitychange", visibility);
  }, []);
  const [waiting, setWaiting] = useState<"joining" | "pending" | null>("joining");
  const seat = useRef("");
  const joining = useRef(true);
  const pending = useRef<BlackjackIntent | null>(null);

  useLayoutEffect(() => {
    if (!table || joining.current) return;
    if (pending.current && actionPending(table, seat.current, pending.current)) return;
    pending.current = null;
    setWaiting(null);
  }, [table]);

  function submit(intent: BlackjackIntent) {
    if (!table || joining.current || pending.current || performance.now() >= table.endsAt) return;
    if (!send(intent)) return;
    pending.current = intent;
    setWaiting("pending");
    if (intent.type === "move" && intent.move === "stand") playSound("lockIn");
  }

  const state: BlackjackState = {
    frame,
    live: waiting !== "joining",
    waiting: waiting !== null,
    bet(amount) {
      if (table?.phase !== "betting" || table.bets[seat.current]) return;
      submit({ type: "bet", round: table.round, amount });
    },
    move(move) {
      if (table?.phase !== "play") return;
      const hand = table.hands[seat.current];
      if (hand?.status !== "playing") return;
      submit({
        type: "move",
        round: table.round,
        cardCount: hand.cards.length,
        move,
      });
    },
  };

  return {
    state,
    players: table && frame ? visiblePlayers(players, phase, table, frame) : players,
    disconnect() {
      seat.current = "";
      joining.current = true;
      pending.current = null;
      setWaiting("joining");
    },
    receive(msg: ServerMessage) {
      if (msg.type === "welcome") seat.current = msg.id;
      if (msg.type !== "table" || !seat.current) return;
      const rejoined = joining.current;
      joining.current = false;
      const received = performance.now();
      setSnapshot((last) => receiveTable(last, msg, received, rejoined));
    },
    // Back in the lobby.
    reset() {
      pending.current = null;
      setSnapshot(null);
      setWaiting("joining");
    },
  };
}
