import { useRef, useState } from "react";
import type { Player } from "../../shared/protocol";
import type { ChatBubble as Bubble, Chat } from "../useRoom";
import { chatEmoji, chatPhrase } from "../chat";
import { useLang } from "../i18n/lang";
import { Avatar } from "./Avatar";
import { ChatBubble } from "./ChatBubble";
import { ChatPicker } from "./ChatPicker";

type Props = {
  players: Player[];
  selfId: string;
  messages: Record<string, Bubble>;
  // Makes this player's own avatar open the chat picker.
  chat?: Chat;
};

// Players in the game, in join order.
export function PlayerStrip({ players, selfId, messages, chat }: Props) {
  const [picking, setPicking] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const { t } = useLang();
  return (
    <div className="relative">
      <ul aria-label={t.players.label} className="flex flex-wrap justify-center gap-2">
        {players
          .filter((p) => !p.watching)
          .map((p) => {
            const self = p.id === selfId;
            const avatar = (
              <Avatar
                name={p.name}
                colour={p.colour}
                small
                hollow={p.away}
                self={self}
                answered={p.answered}
                emoji={chatEmoji(messages[p.id])}
                hint={self && chat?.hint}
              />
            );
            const label = (
              <span className="sr-only">
                {p.name}
                {self && ` (${t.players.you})`}
                {p.away && `, ${t.players.away}`}
                {p.answered && `, ${t.players.answered}`}
              </span>
            );
            return (
              <li key={p.id} data-avatar={p.id} className="relative">
                {self && chat ? (
                  <button
                    type="button"
                    ref={opener}
                    aria-haspopup="dialog"
                    aria-expanded={picking}
                    onClick={() => setPicking(!picking)}
                    className="flex cursor-pointer rounded-full tap-highlight-none"
                  >
                    {avatar}
                    {label}
                    <span className="sr-only">{t.chat.opens}</span>
                  </button>
                ) : (
                  <>
                    {avatar}
                    {label}
                  </>
                )}
                <ChatBubble
                  message={chatPhrase(messages[p.id], t)}
                  place="top-full left-1/2 mt-2 -translate-x-1/2"
                  tail="top"
                />
              </li>
            );
          })}
      </ul>
      {chat && picking && (
        <ChatPicker
          chat={chat}
          opener={opener}
          onClose={() => setPicking(false)}
          place="top-full left-1/2 mt-2 -translate-x-1/2"
        />
      )}
    </div>
  );
}
