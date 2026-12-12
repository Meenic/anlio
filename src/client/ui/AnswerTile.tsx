import type { ReactNode } from "react";
import type { Player } from "../../shared/protocol";
import { useLang } from "../i18n/lang";
import { Avatar } from "./Avatar";
import { CheckIcon, CrossIcon } from "./icons";

// Option i's colour; the answer buttons use the same order.
const BACKGROUNDS = ["bg-sun", "bg-pop", "bg-mint", "bg-sky"];

// Places in a stack; with more pickers, the last place shows "+N".
const MAX_SHOWN = 4;

// By places in the stack: 24 px each, overlapping by 8; at least the ✓ or ✗.
const SIDE_WIDTHS = ["w-6", "w-6", "w-10", "w-14", "w-18"];

type Props = {
  index: number;
  // Right gets a ✓, wrong a ✗ on mist with a danger ring.
  mark?: "right" | "wrong";
  // Mist instead of the option's colour.
  plain?: boolean;
  // Less padding, so the reveal fits on short phones.
  compact?: boolean;
  // The players who picked this option, shown on the right.
  pickers?: Player[];
  children: ReactNode;
};

// An answer option shown flat, for when it can't be picked.
export function AnswerTile({ index, mark, plain, compact, pickers = [], children }: Props) {
  const { lang, t } = useLang();
  let look = plain ? "bg-mist" : BACKGROUNDS[index];
  if (mark === "wrong") look = "bg-mist ring-2 ring-danger ring-inset";
  if (mark === "right") look += " motion-safe:animate-bump";
  const shown = pickers.length > MAX_SHOWN ? pickers.slice(0, MAX_SHOWN - 1) : pickers;
  const more = pickers.length - shown.length;
  const names = new Intl.ListFormat(lang).format(pickers.map((p) => p.name));
  // Both sides take the stack's width.
  const side = SIDE_WIDTHS[shown.length + (more > 0 ? 1 : 0)];
  return (
    <div
      className={`${look} ${compact ? "py-2" : "py-3"} flex items-center gap-2 rounded-2xl px-4 text-center text-lg font-bold text-ink`}
    >
      {(mark || pickers.length > 0) && (
        <span className={`${side} flex shrink-0 ${mark === "wrong" ? "text-danger" : ""}`}>
          {mark === "right" && <CheckIcon />}
          {mark === "wrong" && <CrossIcon />}
        </span>
      )}
      <span className="min-w-0 flex-1">
        {children}
        {mark === "right" && <span className="sr-only">{t.reveal.rightAnswer}</span>}
        {mark === "wrong" && <span className="sr-only">{t.reveal.yourPick}</span>}
        {pickers.length > 0 && <span className="sr-only">{t.reveal.pickedBy(names)}</span>}
      </span>
      {(mark || pickers.length > 0) && (
        <span
          aria-hidden="true"
          className={`${side} flex shrink-0 justify-end -space-x-2 motion-safe:animate-pop`}
        >
          {shown.map((p) => (
            <span key={p.id} className="flex rounded-full ring-2 ring-white">
              <Avatar name={p.name} colour={p.colour} tiny />
            </span>
          ))}
          {more > 0 && (
            <span className="grid size-6 place-items-center rounded-full bg-white text-xs ring-2 ring-white">
              +{more}
            </span>
          )}
        </span>
      )}
    </div>
  );
}
