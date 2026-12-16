import { useLayoutEffect, useRef } from "react";
import type { HandResult } from "../../../shared/games/blackjack";
import { useLang } from "../../i18n/lang";

export function Chip({ value }: { value: number }) {
  return (
    <span className="grid size-full place-items-center rounded-full border-4 border-dashed border-white">
      <span className="grid size-9 place-items-center rounded-full border-2 border-shadow font-bold">
        {value}
      </span>
    </span>
  );
}

function Stack() {
  return (
    <span aria-hidden="true" className="relative block h-5 w-6">
      {[2, 1, 0].map((i) => (
        <span
          key={i}
          style={{ top: i * 4 }}
          className="absolute left-0 grid h-3 w-6 place-items-center rounded-full border border-sun-edge bg-sun shadow-[0_2px_0] shadow-sun-edge"
        >
          <span className="h-2 w-5 rounded-full border-2 border-dashed border-white" />
        </span>
      ))}
    </span>
  );
}

export function Stake({
  amount,
  doubled,
  stackRight,
  payout,
  paying,
}: {
  amount: number;
  doubled?: boolean;
  stackRight?: boolean;
  payout?: HandResult;
  paying?: boolean;
}) {
  const { lang, t } = useLang();
  const stack = useRef<HTMLSpanElement>(null);
  const change = payout?.change;
  useLayoutEffect(() => {
    const el = stack.current;
    if (!el || change === undefined || !paying) return;
    const target = document.querySelector(change < 0 ? "[data-shoe]" : "[data-balance]");
    if (!target) return;
    const from = el.getBoundingClientRect();
    const to = target.getBoundingClientRect();
    el.style.setProperty("--to-x", `${to.left + to.width / 2 - from.left - from.width / 2}px`);
    el.style.setProperty("--to-y", `${to.top + to.height / 2 - from.top - from.height / 2}px`);
  }, [paying, change]);
  return (
    <span
      className={`relative inline-flex shrink-0 items-center gap-1.5 font-bold tabular-nums ${stackRight ? "flex-row-reverse" : ""}`}
    >
      <span
        ref={stack}
        className={`z-10 flex -space-x-2 ${payout ? "absolute left-full ml-1.5 opacity-0" : "relative"} ${paying ? "motion-safe:animate-collect" : ""}`}
      >
        {payout && payout.change > 0 && <Stack />}
        {doubled && <Stack />}
        <Stack />
      </span>
      <span aria-hidden="true">{amount.toLocaleString(lang)}</span>
      <span className="sr-only">{t.blackjack.bet(amount)}</span>
    </span>
  );
}
