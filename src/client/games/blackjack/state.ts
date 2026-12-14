import { useState } from "react";
import type { Move, TableMessage } from "../../../shared/games/blackjack";
import type { ClientMessage, ServerMessage } from "../../../shared/protocol";
import { playSound } from "../../sound";

// The table and when this round's play ends on this page's performance.now() clock.
export type TimedTable = TableMessage & { endsAt: number };

export type BlackjackState = {
  // The latest, or null before the first one arrives.
  table: TimedTable | null;
  // A move was sent and its table hasn't come back yet.
  waiting: boolean;
  move: (move: Move) => void;
};

// Blackjack's part of the room: its table and this player's moves.
export function useBlackjack(send: (msg: ClientMessage) => void) {
  const [table, setTable] = useState<TimedTable | null>(null);
  const [waiting, setWaiting] = useState(false);

  const state: BlackjackState = {
    table,
    waiting,
    move(move) {
      if (!table || waiting) return;
      playSound("lockIn");
      setWaiting(true);
      send({ type: "move", round: table.round, move });
    },
  };

  return {
    state,
    receive(msg: ServerMessage) {
      if (msg.type !== "table") return;
      setTable({ ...msg, endsAt: performance.now() + msg.timeLeft });
      setWaiting(false);
    },
    // Back in the lobby.
    reset: () => setWaiting(false),
  };
}
