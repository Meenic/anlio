import type { ReactNode } from "react";

// Option i's colour; the answer buttons use the same order.
const BACKGROUNDS = ["bg-sun", "bg-pop", "bg-mint", "bg-sky"];

type Props = { index: number; children: ReactNode };

// An answer option shown flat, for when it can't be picked.
export function AnswerTile({ index, children }: Props) {
  return (
    <div
      className={`${BACKGROUNDS[index]} rounded-2xl px-4 py-3 text-center text-lg font-bold text-ink`}
    >
      {children}
    </div>
  );
}
