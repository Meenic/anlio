import { useEffect } from "react";
import { CHAT_EMOJIS, CHAT_PHRASES, type ChatId } from "../../shared/protocol";
import type { Chat } from "../useRoom";

type Props = {
  chat: Chat;
  onClose: () => void;
  // Where the panel sits; its positioned ancestor decides what that is relative to.
  place: string;
};

// The preset phrases and emojis, opened from this player's own avatar or row.
// A tap outside or Escape closes it.
export function ChatPicker({ chat, onClose, place }: Props) {
  // Focus goes back to the row or avatar that opened it.
  useEffect(() => {
    const opener = document.activeElement;
    return () => {
      if (opener instanceof HTMLElement) opener.focus();
    };
  }, []);

  useEffect(() => {
    const close = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [onClose]);

  function pick(id: ChatId) {
    chat.send(id);
    onClose();
  }

  return (
    <>
      <div aria-hidden="true" className="fixed inset-0 z-20" onClick={onClose} />
      <div className={`${place} absolute z-30`}>
        <div
          role="dialog"
          aria-label="Chat"
          className="w-64 rounded-3xl bg-white p-3 text-ink shadow-lg shadow-shadow motion-safe:animate-pop"
        >
          <div className="grid grid-cols-2 gap-1.5">
            {CHAT_PHRASES.map((c) => (
              <Option key={c.id} disabled={chat.resting} onClick={() => pick(c.id)}>
                {c.text}
              </Option>
            ))}
          </div>
          <div className="mt-1.5 grid grid-cols-5 gap-1.5 text-2xl">
            {CHAT_EMOJIS.map((c) => (
              <Option key={c.id} emoji disabled={chat.resting} onClick={() => pick(c.id)}>
                {c.text}
              </Option>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

type OptionProps = {
  // No side padding: an emoji glyph can be wider than its button's content box.
  emoji?: boolean;
  disabled: boolean;
  onClick: () => void;
  children: string;
};

function Option({ emoji, disabled, onClick, children }: OptionProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`${emoji ? "" : "px-2"} grid cursor-pointer place-items-center rounded-2xl bg-mist py-1.5 text-center font-semibold tap-highlight-none hover:brightness-95 disabled:opacity-40`}
    >
      {children}
    </button>
  );
}
