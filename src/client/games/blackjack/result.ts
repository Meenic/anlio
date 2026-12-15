import { handValue, type TableMessage } from "../../../shared/games/blackjack";
import type { Sound } from "../../sound";
import type { Frame } from "./timeline";

// The dealer's table can arrive before the phase changes.
export function blackjackSound(table: TableMessage | null, selfId: string): Sound | null {
  if (table?.phase !== "dealer") return null;
  const change = table.results?.[selfId]?.change;
  if (change === undefined) return null;
  return change > 0 ? "win" : change < 0 ? "wrong" : "push";
}

// Compare visible cards, including the face-down one. A return starts a new baseline.
export function tableSounds(before: Frame, frame: Frame, id: string): Sound[] {
  const prev = before.table;
  const { table } = frame;
  if (before.quietUntil !== frame.quietUntil || prev.round !== table.round) return [];
  if (table.bets[id] && !prev.bets[id]) return ["place"];
  if (table.phase === "betting" || prev.phase === "betting") return [];
  if (table.results) {
    if (!frame.paying || prev.results) return [];
    const result = blackjackSound(table, id);
    return result ? [result] : [];
  }

  const hand = table.hands[id];
  const old = prev.hands[id];
  if (!hand?.bet || !old) return [];
  if (table.phase === "dealing") {
    if (hand.cards.length > old.cards.length) {
      return hand.status === "blackjack" ? ["slide", "natural"] : ["slide"];
    }
    if (table.dealer.length > prev.dealer.length || (frame.hidden && !before.hidden))
      return ["slide"];
  }
  if (prev.phase === "play" && hand.cards.length > old.cards.length)
    return hand.bet > old.bet ? ["place", "slide"] : ["slide"];
  if (
    table.phase === "dealer" &&
    prev.phase === "dealer" &&
    table.dealer.length > prev.dealer.length
  ) {
    if (table.dealer.length > 2) return ["slide"];
    return handValue(table.dealer).total === 21 ? ["flip", "natural"] : ["flip"];
  }
  return [];
}
