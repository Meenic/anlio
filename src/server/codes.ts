// No I or O, which read like 1 and 0.
export const CODE_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ";
export const CODE_LENGTH = 4;

// A random room code. `bytes` is for tests.
export function newRoomCode(
  bytes: Uint8Array = crypto.getRandomValues(new Uint8Array(CODE_LENGTH)),
): string {
  return Array.from(bytes, (b) => CODE_LETTERS[b % CODE_LETTERS.length]).join("");
}
