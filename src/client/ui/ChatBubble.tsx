import { useLayoutEffect, useRef } from "react";
import type { ChatText } from "../chat";

type Props = {
  message: ChatText | undefined;
  // Where the bubble sits; its parent needs `relative`.
  place: string;
  // Which side the tail points to: the sender's avatar.
  tail: "left" | "top";
};

// A speech bubble pointing at the sender's avatar.
export function ChatBubble({ message, place, tail }: Props) {
  const box = useRef<HTMLSpanElement>(null);
  const tip = useRef<HTMLSpanElement>(null);

  // Slides the bubble back inside its list, so it never widens the page; the tail stays put.
  useLayoutEffect(() => {
    const el = box.current;
    const list = el?.closest("ul, ol");
    if (!el || !tip.current || !list) return;
    el.style.marginLeft = "";
    const r = el.getBoundingClientRect();
    const bounds = list.getBoundingClientRect();
    const shift = Math.max(bounds.left - r.left, Math.min(0, bounds.right - r.right));
    el.style.marginLeft = `${shift}px`;
    tip.current.style.marginLeft = `${-shift}px`;
  });

  if (!message) return null;
  const tipPlace =
    tail === "left" ? "top-1/2 -left-1 -translate-y-1/2" : "-top-1 left-1/2 -translate-x-1/2";
  return (
    <span ref={box} className={`${place} pointer-events-none absolute z-10 flex`}>
      <span
        key={message.key}
        className="relative rounded-2xl bg-white px-3 py-1 font-bold whitespace-nowrap text-ink shadow-md shadow-shadow motion-safe:animate-pop"
      >
        <span
          ref={tip}
          aria-hidden="true"
          className={`${tipPlace} absolute size-2.5 rotate-45 bg-white`}
        />
        <span className="relative">{message.text}</span>
      </span>
    </span>
  );
}
