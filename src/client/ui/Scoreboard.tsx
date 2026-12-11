import { useRef, useState } from "react";
import type { Player, PlayerScore } from "../../shared/protocol";
import type { ChatBubble as Bubble, Chat } from "../useRoom";
import { chatEmoji, chatPhrase } from "../chat";
import { useLang } from "../i18n/lang";
import { ChatBubble } from "./ChatBubble";
import { ChatPicker } from "./ChatPicker";
import { ChatIcon } from "./icons";

type Props = {
  // Highest first, as the server sends them.
  scores: PlayerScore[];
  // Who has a seat now; anyone away or gone is marked as away.
  players: Player[];
  selfId: string;
  // Points from the last question, shown when above 0.
  points?: Record<string, number>;
  messages?: Record<string, Bubble>;
  // Makes this player's own row open the chat picker.
  chat?: Chat;
};

export function Scoreboard({ scores, players, selfId, points, messages, chat }: Props) {
  const [picking, setPicking] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const { t } = useLang();
  const present = new Set(players.filter((p) => !p.away).map((p) => p.id));
  return (
    <ol className="grid grid-cols-1 gap-1">
      {scores.map((p) => {
        const self = p.id === selfId;
        const gained = points?.[p.id] ?? 0;
        const message = messages?.[p.id];
        const row = (
          <>
            {/* Equal scores share a rank. */}
            <span className="w-6 shrink-0 text-center font-bold text-muted">
              {scores.findIndex((s) => s.score === p.score) + 1}
            </span>
            <span className="min-w-0 flex-1 truncate font-medium">
              {p.name}
              {self && <span className="text-muted"> ({t.players.you})</span>}
              {!present.has(p.id) && <span className="text-muted"> ({t.players.away})</span>}
            </span>
            {self && chat && (
              <span className="text-muted">
                <ChatIcon size="size-5" />
                <span className="sr-only">{t.chat.opens}</span>
              </span>
            )}
            {gained > 0 && (
              <span className="text-sm font-semibold text-muted motion-safe:animate-pop">
                +{gained}
              </span>
            )}
            <span
              className={`font-bold tabular-nums ${gained > 0 ? "motion-safe:animate-pop" : ""}`}
            >
              {p.score}
            </span>
          </>
        );
        const look = "flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-left";
        return (
          <li key={p.id} className={`relative rounded-2xl ${self ? "bg-mist" : ""}`}>
            {self && chat ? (
              <button
                type="button"
                ref={opener}
                aria-haspopup="dialog"
                aria-expanded={picking}
                onClick={() => setPicking(!picking)}
                className={`${look} cursor-pointer tap-highlight-none`}
              >
                {row}
              </button>
            ) : (
              <div className={look}>{row}</div>
            )}
            {/* No avatar here, so emojis get a bubble too. */}
            <ChatBubble
              message={chatPhrase(message, t) ?? chatEmoji(message)}
              place="inset-y-0 left-12 items-center"
              tail="left"
            />
            {self && chat && picking && (
              <ChatPicker
                chat={chat}
                opener={opener}
                onClose={() => setPicking(false)}
                place="top-full left-0 mt-1"
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}
