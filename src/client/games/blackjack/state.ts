import { useRef, useState } from "react";
import type { BlackjackIntent, Move, TableMessage } from "../../../shared/games/blackjack";
import type { ServerMessage } from "../../../shared/protocol";
import { playSound } from "../../sound";

// Phase deadline on the page's performance.now() clock.
export type TimedTable = TableMessage & { endsAt: number };

export type BlackjackState = {
  // The latest, or null before the first one arrives.
  table: TimedTable | null;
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
export function useBlackjack(send: (msg: BlackjackIntent) => boolean) {
  const [table, setTable] = useState<TimedTable | null>(null);
  const [waiting, setWaiting] = useState(true);
  const seat = useRef("");
  const joining = useRef(true);
  const pending = useRef<BlackjackIntent | null>(null);

  function submit(intent: BlackjackIntent) {
    if (!table || joining.current || pending.current || performance.now() >= table.endsAt) return;
    if (!send(intent)) return;
    pending.current = intent;
    setWaiting(true);
    playSound("lockIn");
  }

  const state: BlackjackState = {
    table,
    waiting,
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
    disconnect() {
      seat.current = "";
      joining.current = true;
      pending.current = null;
      setWaiting(true);
    },
    receive(msg: ServerMessage) {
      if (msg.type === "welcome") seat.current = msg.id;
      if (msg.type !== "table" || !seat.current) return;
      const rejoined = joining.current;
      joining.current = false;
      const endsAt = performance.now() + msg.timeLeft;
      setTable((last) => ({
        ...msg,
        endsAt:
          !rejoined && last?.round === msg.round && last.phase === msg.phase
            ? Math.min(last.endsAt, endsAt)
            : endsAt,
      }));
      if (pending.current && actionPending(msg, seat.current, pending.current)) return;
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
