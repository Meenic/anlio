import { CHAT_GAP_MS } from "../shared/protocol";

// A seat may chat again CHAT_GAP_MS after its last message the room sent on.
export function canChat(lastAt: number | undefined, now: number): boolean {
  return lastAt === undefined || now - lastAt >= CHAT_GAP_MS;
}
