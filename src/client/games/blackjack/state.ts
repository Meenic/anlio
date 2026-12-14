import { useRef, useState } from "react";
import type { BlackjackIntent, Move, TableMessage } from "../../../shared/games/blackjack";
import type { ServerMessage } from "../../../shared/protocol";
import { playSound } from "../../sound";

// The table and when this round's play ends on this page's performance.now() clock.
export type TimedTable = TableMessage & { endsAt: number };

export type BlackjackState = {
  // The latest, or null before the first one arrives.
  table: TimedTable | null;
  // Waiting for our move or for a fresh table after joining.
  waiting: boolean;
  move: (move: Move) => void;
};

export function movePending(table: TableMessage, id: string, sent: BlackjackIntent) {
  const hand = table.hands[id];
  return (
    table.round === sent.round && hand?.status === "playing" && hand.cards.length === sent.cardCount
  );
}

// Blackjack's part of the room: its table and this player's moves.
export function useBlackjack(send: (msg: BlackjackIntent) => boolean) {
  const [table, setTable] = useState<TimedTable | null>(null);
  const [waiting, setWaiting] = useState(true);
  const seat = useRef("");
  const pending = useRef<BlackjackIntent | null>(null);

  const state: BlackjackState = {
    table,
    waiting,
    move(move) {
      if (!table || waiting || pending.current) return;
      const hand = table.hands[seat.current];
      if (hand?.status !== "playing") return;
      const intent: BlackjackIntent = {
        type: "move",
        round: table.round,
        cardCount: hand.cards.length,
        move,
      };
      if (!send(intent)) return;
      pending.current = intent;
      setWaiting(true);
      playSound("lockIn");
    },
  };

  return {
    state,
    disconnect() {
      seat.current = "";
      pending.current = null;
      setWaiting(true);
    },
    receive(msg: ServerMessage) {
      if (msg.type === "welcome") seat.current = msg.id;
      if (msg.type !== "table" || !seat.current) return;
      setTable({ ...msg, endsAt: performance.now() + msg.timeLeft });
      if (pending.current && movePending(msg, seat.current, pending.current)) return;
      pending.current = null;
      setWaiting(false);
    },
    // Back in the lobby.
    reset() {
      pending.current = null;
      setTable(null);
      setWaiting(true);
    },
  };
}
