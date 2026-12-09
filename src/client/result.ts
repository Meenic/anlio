import type { RevealMessage } from "../shared/protocol";

export type Result = "right" | "wrong" | "timeUp";

// This player's result in a reveal; no answer means time ran out.
export function revealResult(reveal: RevealMessage, selfId: string): Result {
  const choice = reveal.answersByPlayer[selfId];
  if (choice === undefined) return "timeUp";
  return choice === reveal.correct ? "right" : "wrong";
}
