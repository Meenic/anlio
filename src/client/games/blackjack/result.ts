import type { TableMessage } from "../../../shared/games/blackjack";
import type { Sound } from "../../sound";

// The dealer's table can arrive before the phase changes.
export function blackjackSound(table: TableMessage | null, selfId: string): Sound | null {
  if (table?.phase !== "dealer") return null;
  const change = table.results?.[selfId]?.change;
  if (!change) return null;
  return change > 0 ? "right" : "wrong";
}
