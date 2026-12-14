import type { TableMessage } from "../../../shared/games/blackjack";
import type { Phase } from "../../../shared/protocol";
import type { Sound } from "../../sound";

// The sound for entering a blackjack phase: this player's win or loss on the dealer's turn.
export function blackjackSound(
  phase: Phase,
  table: TableMessage | null,
  selfId: string,
): Sound | null {
  const change = phase === "dealer" ? table?.results?.[selfId]?.change : undefined;
  if (!change) return null;
  return change > 0 ? "right" : "wrong";
}
