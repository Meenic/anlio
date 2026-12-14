import type { WSMessage } from "partyserver";
import {
  CHAT_IDS,
  type ChatId,
  type ClientMessage,
  NAME_MAX_LENGTH,
  TOKEN_PATTERN,
} from "../shared/protocol";
import { parseIntent, parseSettings } from "./games";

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
      const settings = parseSettings(msg);
      return settings && { type: "settings", ...settings };
    }
    case "start":
      return { type: "start" };
    case "playAgain":
      return { type: "playAgain" };
    case "chat":
      return isChatId(msg.id) ? { type: "chat", id: msg.id } : null;
    default:
      return parseIntent(msg);
  }
}

function isChatId(value: unknown): value is ChatId {
  return CHAT_IDS.some((id) => id === value);
}

function isToken(value: unknown): value is string {
  return typeof value === "string" && TOKEN_PATTERN.test(value);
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
