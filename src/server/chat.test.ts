import { describe, expect, it } from "vitest";
import { CHAT_GAP_MS } from "../shared/protocol";
import { canChat } from "./chat";

describe("canChat", () => {
  it("lets a seat's first message through", () => {
    expect(canChat(undefined, 1_000)).toBe(true);
  });

  it("drops a message inside the gap", () => {
    expect(canChat(1_000, 1_000)).toBe(false);
    expect(canChat(1_000, 1_000 + CHAT_GAP_MS - 1)).toBe(false);
  });

  it("lets a message through at or after the gap", () => {
    expect(canChat(1_000, 1_000 + CHAT_GAP_MS)).toBe(true);
    expect(canChat(1_000, 1_000 + CHAT_GAP_MS * 10)).toBe(true);
  });
});
