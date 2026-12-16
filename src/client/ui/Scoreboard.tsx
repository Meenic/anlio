import { useRef, useState } from "react";
import type { Player, PlayerScore } from "../../shared/protocol";
import type { ChatBubble as Bubble, Chat } from "../useRoom";
import { chatEmoji, chatPhrase } from "../chat";
import { useLang } from "../i18n/lang";
import { ChatBubble } from "./ChatBubble";
import { ChatPicker } from "./ChatPicker";
import { ChatIcon, CrownIcon } from "./icons";

type Props = {
  // Highest first, as the server sends them.
  scores: PlayerScore[];
  chips?: boolean;
  // Who has a seat now; anyone away or gone is marked as away.
  players: Player[];
  selfId: string;
  // Points from the last question, shown when above 0.
  points?: Record<string, number>;
  messages?: Record<string, Bubble>;
  // Makes this player's own row open the chat picker.
  chat?: Chat;
};

export function Scoreboard({ scores, chips, players, selfId, points, messages, chat }: Props) {
  const [picking, setPicking] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const { t } = useLang();
  const present = new Set(players.filter((p) => !p.away).map((p) => p.id));
  return (
    <ol className="grid grid-cols-1 gap-1">
      {scores.map((p) => {
        const self = p.id === selfId;
        const rank = scores.findIndex((s) => s.score === p.score) + 1;
        const winner = chips && rank === 1 && p.score > 0;
        const secondary = winner ? "text-ink" : "text-muted";
        const gained = points?.[p.id] ?? 0;
        const message = messages?.[p.id];
        const row = (
          <>
            <span className="w-6 shrink-0 text-center font-bold">
              {winner && <CrownIcon />}
              <span className={winner ? "sr-only" : "text-muted"}>{rank}</span>
            </span>
            <span className={`min-w-0 flex-1 truncate ${winner ? "font-bold" : "font-medium"}`}>
              {p.name}
              {self && <span className={secondary}> ({t.players.you})</span>}
              {!present.has(p.id) && <span className={secondary}> ({t.players.away})</span>}
            </span>
            {self && chat && (
              <span className={secondary}>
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
              className={`font-bold tabular-nums ${chips ? "shrink-0 rounded-full bg-night px-3 py-1 text-sm text-white" : ""} ${gained > 0 ? "motion-safe:animate-pop" : ""}`}
            >
              {chips ? t.blackjack.chips(p.score) : p.score}
            </span>
          </>
        );
        const look = `flex w-full items-center rounded-2xl px-3 text-left ${chips ? "gap-2 py-3" : "gap-3 py-2"}`;
        return (
          <li
            key={p.id}
            className={`relative rounded-2xl ${winner ? "bg-sun" : self ? "bg-mist" : ""}`}
          >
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
