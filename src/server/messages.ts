import type { WSMessage } from "partyserver";
import {
  CATEGORIES,
  type CategoryId,
  CHAT,
  type ChatId,
  type ClientMessage,
  DIFFICULTIES,
  type DifficultyId,
  NAME_MAX_LENGTH,
  OPTION_COUNT,
  QUESTION_COUNTS,
  TIME_LIMITS_MS,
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
    case "settings": {
      const { count, timeLimit, category, difficulty } = msg;
      if (!isOneOf(count, QUESTION_COUNTS) || !isOneOf(timeLimit, TIME_LIMITS_MS)) return null;
      if (!isCategory(category) || !isDifficulty(difficulty)) return null;
      return { type: "settings", count, timeLimit, category, difficulty };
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
    case "chat":
      return isChatId(msg.id) ? { type: "chat", id: msg.id } : null;
    default:
      return null;
  }
}

function isOneOf(value: unknown, list: readonly number[]): value is number {
  return typeof value === "number" && list.includes(value);
}

function isCategory(value: unknown): value is CategoryId {
  return CATEGORIES.some((c) => c.id === value);
}

function isDifficulty(value: unknown): value is DifficultyId {
  return DIFFICULTIES.some((d) => d.id === value);
}

function isChatId(value: unknown): value is ChatId {
  return CHAT.some((c) => c.id === value);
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
