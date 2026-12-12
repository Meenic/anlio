import { describe, expect, it } from "vitest";
import { ROOM_CODE_PATTERN } from "../shared/protocol";
import { CODE_LENGTH, newRoomCode } from "./codes";

describe("newRoomCode", () => {
  it("makes codes the rooms accept", () => {
    for (let i = 0; i < 100; i++) {
      const code = newRoomCode();
      expect(code).toHaveLength(CODE_LENGTH);
      expect(code).toMatch(ROOM_CODE_PATTERN);
    }
  });

  it("never uses I or O", () => {
    const all = Uint8Array.from({ length: 256 }, (_, i) => i);
    expect(newRoomCode(all)).not.toMatch(/[IO]/);
  });

  it("maps bytes to letters", () => {
    expect(newRoomCode(Uint8Array.from([0, 1, 23, 24]))).toBe("ABZA");
  });
});
