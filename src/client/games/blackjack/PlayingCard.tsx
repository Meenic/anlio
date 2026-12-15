import { useLayoutEffect, useRef } from "react";
import type { Frame, Flight } from "./timeline";
import { FLIGHT_MS } from "../../../shared/games/blackjack-timing";
import type { Card, Rank, Suit } from "../../../shared/games/blackjack";
import { useLang } from "../../i18n/lang";

const paths = {
  S: "M12 1C9 5 1 9 1 14a5 5 0 0 0 10 1c0 3-1 5-4 8h10c-3-3-4-5-4-8a5 5 0 0 0 10-1C23 9 15 5 12 1Z",
  H: "M12 22C9 19 1 13 1 8a6 6 0 0 1 11-3 6 6 0 0 1 11 3c0 5-8 11-11 14Z",
  D: "M12 1 22 12 12 23 2 12Z",
  C: "M10 11a5.3 5.3 0 1 1 4 0 5 5 0 1 1-1 4c0 4 2 6 4 8H7c2-2 4-4 4-8a5 5 0 1 1-1-4Z",
};

function Pip({ suit, size }: { suit: Suit; size: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`${size} fill-current`} aria-hidden="true">
      <path d={paths[suit]} />
    </svg>
  );
}

// A mirrored A inside interlocking diamonds.
function Back() {
  return (
    <svg
      viewBox="0 0 54 76"
      aria-hidden="true"
      preserveAspectRatio="none"
      className="size-full rounded-[inherit]"
    >
      <path fill="currentColor" className="text-sky-edge" d="M0 0h54v76H0z" />
      <path className="fill-grape" d="M0 0h54L0 76h54z" />
      <g fill="none" stroke="currentColor" strokeWidth="1.5" className="text-sky">
        <path d="M-12 38 27 -1 66 38 27 77ZM-1 38 27 10 55 38 27 66ZM-12 0 27 39 66 0M-12 76 27 37 66 76" />
        <rect x="3" y="3" width="48" height="70" rx="5" />
      </g>
      <path d="M27 16 46 38 27 60 8 38Z" className="fill-violet stroke-lilac" strokeWidth="2" />
      <path
        d="m19 40 8-14 8 14m-16-4 8 14 8-14"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinejoin="round"
        strokeLinecap="round"
        fill="none"
        className="text-white"
      />
      <path d="m27 33 4 5-4 5-4-5Z" className="fill-sun" />
    </svg>
  );
}

export function Shoe() {
  return (
    <span
      aria-hidden="true"
      data-shoe=""
      className="absolute top-3 right-5 block h-11 w-8 rotate-12 md:top-5 md:right-7 md:h-14 md:w-10"
    >
      {[2, 1, 0].map((i) => (
        <span
          key={i}
          style={{ transform: `translate(${i * 2}px, ${i * 2}px)` }}
          className="absolute inset-0 rounded-md border-2 border-white bg-white shadow-sm shadow-night"
        >
          <Back />
        </span>
      ))}
    </span>
  );
}

function Face({ card, small, tight }: { card: Card; small: boolean; tight: boolean }) {
  const { t } = useLang();
  const suit = card.slice(-1) as Suit;
  const rank = card.slice(0, -1) as Rank;
  const corner = (
    <span
      className={`grid justify-items-center leading-none font-bold ${small || tight ? "text-xs" : "text-base md:text-lg"}`}
    >
      {rank}
      <Pip suit={suit} size={small || tight ? "size-2.5" : "size-3 md:size-3.5"} />
    </span>
  );
  return (
    <span
      role="img"
      aria-label={t.blackjack.card(rank, suit)}
      className={`${suit === "H" || suit === "D" ? "text-danger" : "text-ink"} block size-full`}
    >
      <span
        className={
          small
            ? "grid h-full place-items-center"
            : tight
              ? "absolute top-0 left-0"
              : "absolute top-0 left-0.5"
        }
      >
        {corner}
      </span>
      {!small && (
        <>
          {!tight && (
            <Pip suit={suit} size="absolute top-1/2 left-1/2 size-6 -translate-1/2 md:size-7" />
          )}
          <span className="absolute right-0.5 bottom-0 hidden rotate-180 group-last/card:block">
            {corner}
          </span>
        </>
      )}
    </span>
  );
}

// Fly a back above the table, outside the sidebar's scroll container.
export function FlyingCard({ flight }: { flight: Flight }) {
  const ref = useRef<HTMLSpanElement>(null);
  const initial = useRef(flight);
  useLayoutEffect(() => {
    const flight = initial.current;
    const el = ref.current;
    const shoe = document.querySelector("[data-shoe]")?.getBoundingClientRect();
    if (!el || !shoe) return;
    const targets = document.querySelectorAll(`[data-slot="${flight.seat}-${flight.index}"]`);
    const destination =
      Array.from(targets).find(
        (target) => !target.closest("details:not([open])") && target.getBoundingClientRect().width,
      ) ?? document.querySelector(`[data-avatar="${flight.seat}"]`);
    if (!destination) return;
    const end = destination.getBoundingClientRect();
    const deltaX = shoe.left + shoe.width / 2 - end.left - end.width / 2;
    const deltaY = shoe.top + shoe.height / 2 - end.top - end.height / 2;
    el.style.setProperty("--from-x", `${deltaX}px`);
    el.style.setProperty("--from-y", `${deltaY}px`);
    el.style.setProperty("--scale", String(36 / end.width));
    Object.assign(el.style, {
      left: `${end.left}px`,
      top: `${end.top}px`,
      width: `${end.width}px`,
      height: `${end.height}px`,
      animationDelay: `-${flight.elapsed}ms`,
      animationDuration: `${FLIGHT_MS}ms`,
    });
  }, []);
  return (
    <span
      aria-hidden="true"
      ref={ref}
      className="pointer-events-none fixed z-20 hidden rounded-md border-2 border-white bg-white shadow-lg motion-safe:block motion-safe:animate-fly"
    >
      <Back />
    </span>
  );
}

// Keep the last card whole. Earlier slots shrink to overlap long hands.
export function Cards({
  cards,
  small = false,
  seat,
  frame,
}: {
  cards: readonly Card[];
  small?: boolean;
  seat: string;
  frame: Frame;
}) {
  const { t } = useLang();
  const dealer = seat === "dealer";
  const hidden = dealer && frame.hidden;
  const slots: (Card | undefined)[] = hidden ? [...cards, undefined] : [...cards];
  if (frame.table.phase === "dealing") slots.length = 2;
  else if (dealer && frame.flights.length) slots.push(undefined);
  const moving = frame.moving.has(seat);
  const dense = small && slots.length > 6;
  const width = dense ? "w-4.5 shrink-0" : small ? "w-6" : "w-11 md:w-13";
  const size = small ? "h-8 w-5 rounded-md" : "h-19 w-13.5 rounded-lg md:h-22.5 md:w-16";
  const face = dense
    ? "h-7 w-4.5"
    : `${size} border-2 border-white bg-white shadow-md ring-1 shadow-shadow ring-shadow`;
  return (
    <span className={`flex min-w-0 ${dense ? "flex-wrap" : ""}`}>
      {Array.from(slots, (card, i) => (
        <span key={i} className={`group/card min-w-0 last:w-auto last:shrink-0 ${width}`}>
          <span
            data-slot={`${seat}-${i}`}
            className={`relative block ${face} ${!card && !(hidden && i === 1) ? "invisible" : ""} ${dealer && i === 1 && frame.flip ? (frame.flip === "back" ? "motion-safe:animate-turn-away" : "motion-safe:animate-turn-up") : moving && i === cards.length - 1 && i >= 2 ? "motion-safe:animate-draw" : ""}`}
          >
            {card ? (
              <Face card={card} small={small} tight={slots.length > 6 && i < slots.length - 1} />
            ) : (
              hidden &&
              i === 1 && (
                <>
                  <Back />
                  <span className="sr-only">{t.blackjack.hidden}</span>
                </>
              )
            )}
          </span>
        </span>
      ))}
    </span>
  );
}
