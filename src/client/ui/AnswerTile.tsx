import type { ReactNode } from "react";
import { useLang } from "../i18n/lang";
import { CheckIcon, CrossIcon } from "./icons";

// Option i's colour; the answer buttons use the same order.
const BACKGROUNDS = ["bg-sun", "bg-pop", "bg-mint", "bg-sky"];

type Props = {
  index: number;
  // Right gets a ✓, wrong a ✗ on mist with a danger ring.
  mark?: "right" | "wrong";
  // Mist instead of the option's colour.
  plain?: boolean;
  // Less padding, so the reveal fits on short phones.
  compact?: boolean;
  children: ReactNode;
};

// An answer option shown flat, for when it can't be picked.
export function AnswerTile({ index, mark, plain, compact, children }: Props) {
  const { t } = useLang();
  let look = plain ? "bg-mist" : BACKGROUNDS[index];
  if (mark === "wrong") look = "bg-mist ring-2 ring-danger ring-inset";
  if (mark === "right") look += " motion-safe:animate-bump";
  return (
    <div
      className={`${look} ${compact ? "py-2" : "py-3"} flex items-center gap-2 rounded-2xl px-4 text-center text-lg font-bold text-ink`}
    >
      {mark && (
        <span className={mark === "wrong" ? "flex text-danger" : "flex"}>
          {mark === "right" ? <CheckIcon /> : <CrossIcon />}
        </span>
      )}
      <span className="min-w-0 flex-1">
        {children}
        {mark === "right" && <span className="sr-only">{t.reveal.rightAnswer}</span>}
        {mark === "wrong" && <span className="sr-only">{t.reveal.yourPick}</span>}
      </span>
      {/* Balances the icon so the text stays centred. */}
      {mark && <span className="size-6 shrink-0" />}
    </div>
  );
}
