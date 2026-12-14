import type { RevealMessage } from "../../../shared/games/trivia";
import type { Player } from "../../../shared/protocol";

export type Result = "right" | "wrong" | "timeUp";

// This player's result in a reveal; no answer means time ran out.
export function revealResult(reveal: RevealMessage, selfId: string): Result {
  const choice = reveal.answersByPlayer[selfId];
  if (choice === undefined) return "timeUp";
  return choice === reveal.correct ? "right" : "wrong";
}

// Each option's players, most points first, ties in seat order.
// Ids without a seat are skipped.
export function pickersByOption(
  reveal: RevealMessage,
  players: Player[],
  optionCount: number,
): Player[][] {
  const pickers = Array.from({ length: optionCount }, (): Player[] => []);
  for (const player of players) {
    const choice = reveal.answersByPlayer[player.id];
    if (choice !== undefined) pickers[choice]?.push(player);
  }
  const points = (p: Player) => reveal.pointsByPlayer[p.id] ?? 0;
  for (const list of pickers) list.sort((a, b) => points(b) - points(a));
  return pickers;
}
