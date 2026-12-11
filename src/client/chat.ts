import { CHAT_EMOJIS, CHAT_PHRASES } from "../shared/protocol";
import type { Messages } from "./i18n/en";
import type { ChatBubble as Bubble } from "./useRoom";

export type ChatText = { text: string; key: number };

// The message's text if it is an emoji, which shows inside the sender's avatar.
export function chatEmoji(bubble: Bubble | undefined): ChatText | undefined {
  const emoji = bubble && CHAT_EMOJIS.find((c) => c.id === bubble.id);
  return emoji && { text: emoji.text, key: bubble.key };
}

// The message's text if it is a phrase, which shows in a speech bubble.
export function chatPhrase(bubble: Bubble | undefined, t: Messages): ChatText | undefined {
  const phrase = bubble && CHAT_PHRASES.find((id) => id === bubble.id);
  return phrase && { text: t.chat.phrases[phrase], key: bubble.key };
}
