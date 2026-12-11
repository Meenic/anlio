import { type RefObject, useEffect, useRef } from "react";
import { CHAT_EMOJIS, CHAT_PHRASES, type ChatId } from "../../shared/protocol";
import { useLang } from "../i18n/lang";
import type { Chat } from "../useRoom";

type Props = {
  chat: Chat;
  // The button that opened it, which toggles it itself.
  opener: RefObject<HTMLButtonElement | null>;
  onClose: () => void;
  // Where the panel sits; its positioned ancestor decides what that is relative to.
  place: string;
};

// The preset phrases and emojis, opened from this player's own avatar or row.
// A pick or Escape closes it and focuses the opener. A press anywhere else closes it
// and still reaches what was pressed.
export function ChatPicker({ chat, opener, onClose, place }: Props) {
  const panel = useRef<HTMLDivElement>(null);
  const { t } = useLang();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      opener.current?.focus();
      onClose();
    };
    const onPress = (e: PointerEvent) => {
      if (!(e.target instanceof Node)) return;
      if (panel.current?.contains(e.target) || opener.current?.contains(e.target)) return;
      onClose();
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPress);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPress);
    };
  }, [opener, onClose]);

  function pick(id: ChatId) {
    chat.send(id);
    opener.current?.focus();
    onClose();
  }

  return (
    <div ref={panel} className={`${place} absolute z-30`}>
      <div
        role="dialog"
        aria-label={t.chat.label}
        className="w-64 rounded-3xl bg-white p-3 text-ink shadow-lg shadow-shadow motion-safe:animate-pop"
      >
        <div className="grid grid-cols-2 gap-1.5">
          {CHAT_PHRASES.map((id) => (
            <Option key={id} disabled={chat.resting} onClick={() => pick(id)}>
              {t.chat.phrases[id]}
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
