import { handValue, type TableMessage } from "../../../shared/games/blackjack";
import type { TableSound } from "./sounds";
import type { Frame } from "./timeline";

// The dealer's table can arrive before the phase changes.
export function blackjackSound(table: TableMessage | null, selfId: string): TableSound | null {
  if (table?.phase !== "dealer") return null;
  const change = table.results?.[selfId]?.change;
  if (change === undefined) return null;
  return change > 0 ? "win" : change < 0 ? "lose" : "push";
}

// A return starts a new baseline.
export function tableSounds(before: Frame, frame: Frame, id: string): TableSound[] {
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
  if (prev.phase === table.phase && table.phase !== "play") {
    const sounds: TableSound[] = [];
    if (table.phase === "dealer" && before.hidden && !frame.hidden && table.dealer.length === 2) {
      sounds.push("flip");
      if (handValue(table.dealer).total === 21) sounds.push("natural");
    } else if (
      frame.slides[id] !== before.slides[id] ||
      frame.slides.dealer !== before.slides.dealer
    ) {
      sounds.push("slide");
    }
    if (table.phase === "dealing" && hand.status === "blackjack" && old.status !== "blackjack")
      sounds.push("natural");
    return sounds;
  }
  if (prev.phase === "play" && hand.cards.length > old.cards.length)
    return hand.bet > old.bet ? ["place", "slide"] : ["slide"];
  return [];
}
