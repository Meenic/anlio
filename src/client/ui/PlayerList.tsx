import { type ReactNode, useRef, useState } from "react";
import type { Player } from "../../shared/protocol";
import type { ChatBubble as Bubble, Chat } from "../useRoom";
import { chatEmoji, chatPhrase } from "../chat";
import { useLang } from "../i18n/lang";
import { Avatar } from "./Avatar";
import { ChatBubble } from "./ChatBubble";
import { ChatPicker } from "./ChatPicker";
import { CheckIcon } from "./icons";

type Props = {
  players: Player[];
  selfId: string;
  // Scores and ✓ marks; off in the lobby.
  scores?: boolean;
  details?: (player: Player) => ReactNode;
  compact?: boolean;
  points?: Record<string, number>;
  messages?: Record<string, Bubble>;
  // Makes this player's own row open the chat picker.
  chat?: Chat;
};

// Highest score first, ties in join order, watchers last.
export function PlayerList({
  players,
  selfId,
  scores,
  points,
  messages,
  chat,
  details,
  compact,
}: Props) {
  const [picking, setPicking] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const { lang, t } = useLang();
  const sorted = [...players].sort(
    (a, b) => Number(a.watching) - Number(b.watching) || b.score - a.score,
  );
  return (
    <>
      {!compact && <h2 className="mb-3 text-lg font-bold">{t.players.heading(players.length)}</h2>}
      <ul
        className={`${details ? (compact ? "max-h-72 overflow-y-auto" : "-mb-1 max-h-[calc(92dvh-8rem)] overflow-y-auto pb-1") : ""} grid grid-cols-1 gap-1`}
      >
        {sorted.map((p) => {
          const self = p.id === selfId;
          const status = [
            self && t.players.you,
            p.away && t.players.away,
            p.watching && t.players.watching,
          ].filter(Boolean);
          const gained = points?.[p.id] ?? 0;
          const message = messages?.[p.id];
          const row = (
            <>
              <Avatar
                small={!!details}
                name={p.name}
                colour={p.colour}
                emoji={chatEmoji(message)}
                hint={self && chat?.hint}
              />
              <span className="block min-w-0 flex-1">
                <span className="flex items-center gap-1.5">
                  <span className="truncate font-medium">{p.name}</span>
                  {p.isHost && (
                    <span className="shrink-0 rounded-full bg-sun px-2 text-xs font-bold">
                      {t.players.host}
                    </span>
                  )}
                </span>
                {status.length > 0 && (
                  <span className="block text-sm text-muted">{status.join(" · ")}</span>
                )}
              </span>
              {scores && !details && p.answered && (
                <span className="flex text-mint-edge motion-safe:animate-grow">
                  <CheckIcon />
                  <span className="sr-only">{t.players.answered}</span>
                </span>
              )}
              {scores && gained !== 0 && (
                <span className="text-sm font-semibold text-muted motion-safe:animate-pop">
                  {gained > 0 ? `+${gained}` : `−${-gained}`}
                </span>
              )}
              {scores && !p.watching && (
                <span
                  className={`font-bold tabular-nums ${gained !== 0 ? "motion-safe:animate-pop" : ""}`}
                >
                  {details ? p.score.toLocaleString(lang) : p.score}
                </span>
              )}
              {details?.(p)}
            </>
          );
          const look = `${details ? "flex-wrap gap-x-2 -outline-offset-2 md:gap-y-1" : "gap-3"} ${compact ? "py-0.5" : "py-1.5"} flex w-full items-center rounded-2xl px-2 text-left`;
          return (
            <li
              key={p.id}
              className={`${details ? "" : "relative motion-safe:animate-enter"} rounded-2xl ${self ? "bg-mist" : ""}`}
            >
              <div className="relative">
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
                    <span className="sr-only">{t.chat.opens}</span>
                  </button>
                ) : (
                  <div className={look}>{row}</div>
                )}
                <ChatBubble
                  message={chatPhrase(message, t)}
                  place={details ? "top-1.5 left-12" : "inset-y-0 left-15 items-center"}
                  tail="left"
                />
              </div>
              {self && chat && picking && (
                <ChatPicker
                  chat={chat}
                  opener={opener}
                  onClose={() => setPicking(false)}
                  place={details ? "top-10 left-1/2 -translate-x-1/2" : "top-full left-0 mt-1"}
                />
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
