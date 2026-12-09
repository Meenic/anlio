import type { WSMessage } from "partyserver";
import {
  type ClientMessage,
  NAME_MAX_LENGTH,
  OPTION_COUNT,
  TOKEN_PATTERN,
} from "../shared/protocol";

export const MAX_MESSAGE_LENGTH = 1024;

// Checks type and shape, and keeps only the known fields.
export function parseClientMessage(raw: WSMessage): ClientMessage | null {
  if (typeof raw !== "string" || raw.length > MAX_MESSAGE_LENGTH) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof data !== "object" || data === null) return null;
  const msg = data as Record<string, unknown>;
  switch (msg.type) {
    case "join": {
      const { name, token, resume } = msg;
      if (typeof name !== "string" || !isToken(token)) return null;
      if (resume === undefined) return { type: "join", name, token };
      return isToken(resume) ? { type: "join", name, token, resume } : null;
    }
    case "start":
      return { type: "start" };
    case "answer": {
      const { questionIndex, choice } = msg;
      if (!isIntInRange(questionIndex, 0, Number.MAX_SAFE_INTEGER)) return null;
      if (!isIntInRange(choice, 0, OPTION_COUNT - 1)) return null;
      return { type: "answer", questionIndex, choice };
    }
    case "playAgain":
      return { type: "playAgain" };
    default:
      return null;
  }
}

function isToken(value: unknown): value is string {
  return typeof value === "string" && TOKEN_PATTERN.test(value);
}

function isIntInRange(value: unknown, min: number, max: number): value is number {
  return Number.isInteger(value) && (value as number) >= min && (value as number) <= max;
}

export function cleanName(raw: string): string {
  return raw
    .replace(/<[^>]*>/g, "") // tags
    .replace(/[<>\p{Cc}]/gu, "") // stray brackets, control chars
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, NAME_MAX_LENGTH)
    .trim();
}
