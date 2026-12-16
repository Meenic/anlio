import { useEffect, useLayoutEffect, useRef } from "react";
import { type HandResult, type HandTable, handValue } from "../../../shared/games/blackjack";
import type { Player } from "../../../shared/protocol";
import type { Messages } from "../../i18n/en";
import { useLang } from "../../i18n/lang";
import { playSound } from "../../sound";
import { Button } from "../../ui/Button";
import { CheckIcon, ClockIcon, CrossIcon } from "../../ui/icons";
import { TimerBar } from "../../ui/TimerBar";
import { Betting } from "./Betting";
import { Stake } from "./Chips";
import { Friends, HandStatus, Total } from "./Friends";
import { Cards, FlyingCard, Shoe } from "./PlayingCard";
import { tableSounds } from "./result";
import type { BlackjackState } from "./state";
import type { Frame } from "./timeline";

type Props = {
  frame: Frame;
  blackjack: BlackjackState;
  players: Player[];
  selfId: string;
  watching: boolean;
};

export function Table({ frame, blackjack, players, selfId, watching }: Props) {
  const previous = useRef(frame);
  useEffect(() => {
    const before = previous.current;
    previous.current = frame;
    if (!blackjack.live || watching || document.hidden) return;
    for (const sound of tableSounds(before, frame, selfId)) playSound(sound);
  }, [frame, blackjack.live, watching, selfId]);

  const {
    t: { blackjack: b },
  } = useLang();
  const { table } = frame;
  const playing = table.phase === "play" && table.hands[selfId]?.status === "playing";
  const heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    const title = heading.current;
    if (table.phase === "dealer" && title && title.getBoundingClientRect().top < 0)
      title.scrollIntoView({ block: "start" });
  }, [table.phase]);
  useLayoutEffect(() => {
    if ((table.phase === "betting" || playing) && document.activeElement === document.body)
      heading.current?.focus();
  }, [table.phase, table.round, playing]);
  const remaining =
    table.phase === "play"
      ? players.filter((p) => p.id !== selfId && !p.away && table.hands[p.id]?.status === "playing")
          .length
      : 0;
  const settled = table.phase === "dealer" && !!table.results;
  const secondsUnit = (
    <>
      <span aria-hidden="true">{b.secondsUnit}</span>
      <span className="sr-only">{b.secondsSpoken}</span>
    </>
  );
  const last = table.round + 1 === table.total || players.every((p) => p.score === 0);
  const title = {
    betting: b.betting,
    dealing: b.dealing,
    play: playing ? b.move : b.done,
    dealer: settled ? (last ? b.final : b.nextRound) : b.dealerTurn,
  }[table.phase];
  return (
    <>
      <div className="mb-2 flex min-h-7 items-center justify-between gap-3 md:mb-3">
        <h2
          ref={heading}
          tabIndex={-1}
          className="scroll-mt-4 rounded font-bold outline-offset-2 md:text-xl"
          aria-live="polite"
        >
          {title}
        </h2>
        {settled && (
          <span role="timer" className="font-bold tabular-nums">
            {frame.seconds} {secondsUnit}
          </span>
        )}
        {(table.phase === "betting" || table.phase === "play") && (
          <div className="min-w-20 flex-1">
            <TimerBar endsAt={table.endsAt} timeLimit={table.timeLimit} secondsUnit={secondsUnit} />
          </div>
        )}
      </div>
      {table.phase === "betting" ? (
        <Betting
          key={table.round}
          table={table}
          players={players}
          selfId={selfId}
          watching={watching}
          waiting={blackjack.waiting}
          bet={blackjack.bet}
        />
      ) : (
        <Hands
          frame={frame}
          table={table}
          selfId={selfId}
          remaining={remaining}
          balance={players.find((p) => p.id === selfId)?.score ?? 0}
          watching={watching}
          blackjack={blackjack}
        />
      )}
      <Friends
        remaining={playing ? remaining : 0}
        players={players}
        frame={frame}
        selfId={selfId}
      />
      {frame.flights.map((flight) => (
        <FlyingCard key={`${table.round}-${flight.seat}-${flight.index}`} flight={flight} />
      ))}
    </>
  );
}

function Hands({
  frame,
  table,
  selfId,
  remaining,
  balance,
  watching,
  blackjack,
}: {
  frame: Frame;
  table: HandTable;
  selfId: string;
  remaining: number;
  balance: number;
  watching: boolean;
  blackjack: BlackjackState;
}) {
  const { lang, t } = useLang();
  const b = t.blackjack;
  const own = table.hands[selfId];
  const result = table.results?.[selfId];
  const doubled = !!own && own.bet > table.bets[selfId];
  const moving = frame.moving.has(selfId);
  const total = handValue(table.dealer).total;
  const canPlay = table.phase === "play" && own?.status === "playing" && !watching;
  const doubleReason =
    own?.cards.length !== 2 ? b.doubleAfterHit : balance < own.bet * 2 ? b.doubleShort : null;
  const lastHit = useRef<HTMLButtonElement | null>(null);
  useLayoutEffect(() => {
    if (blackjack.waiting) return;
    if (canPlay && document.activeElement === document.body) lastHit.current?.focus();
    lastHit.current = null;
  }, [blackjack.waiting, canPlay]);
  return (
    <>
      <div className="relative rounded-2xl bg-radial from-grape to-violet px-3 py-2 text-white inset-ring-2 inset-ring-chalk md:p-5">
        <Shoe />
        <div role="status" className="mb-1 flex gap-2 text-sm font-semibold md:text-base">
          {b.dealer}
          {table.phase === "dealer" && !frame.hidden && <span className="sr-only">{total}</span>}
          {total > 21 && <span>{b.status.bust}</span>}
          {total === 21 && table.dealer.length === 2 && <span>{b.status.blackjack}</span>}
        </div>
        <div
          className={`${table.dealer.length > 2 || (table.phase === "dealer" && frame.flights.length) ? "pr-10 md:pr-12" : ""} flex items-center justify-center gap-2 md:gap-3`}
        >
          <Cards cards={table.dealer} seat="dealer" frame={frame} />
          <Total cards={table.dealer} moving={frame.flip === "face"} />
        </div>
        {own && own.bet > 0 && (
          <>
            <div className="relative my-2 grid place-items-center md:my-4">
              <svg
                aria-hidden="true"
                viewBox="0 0 300 32"
                preserveAspectRatio="none"
                className="absolute h-full w-full stroke-chalk"
                fill="none"
                strokeWidth="2"
              >
                <path d="M0 4Q150 44 300 4" />
                <path d="M0 10Q150 50 300 10" strokeDasharray="3 5" strokeWidth="1.5" />
                <path
                  className="fill-lilac"
                  stroke="none"
                  d="m59 10 4 7-4 7-4-7zM241 10l4 7-4 7-4-7z"
                />
              </svg>
              <div className="relative flex rounded-full bg-night px-3 py-1 ring-2 ring-chalk">
                <Stake
                  amount={own.bet}
                  doubled={doubled}
                  stackRight
                  payout={result}
                  paying={frame.paying}
                />
              </div>
            </div>
            <div className="flex items-center justify-center gap-2 md:gap-3">
              <Cards cards={own.cards} seat={selfId} frame={frame} />
              <Total cards={own.cards} moving={moving} />
            </div>
            <div className="mt-1 flex justify-between text-sm font-semibold md:text-base">
              <span>{b.you}</span>
              <span
                data-balance=""
                className={frame.paying && result ? "motion-safe:animate-bump" : ""}
              >
                {b.chips(balance)}
              </span>
            </div>
          </>
        )}
      </div>
      <div className="grid min-h-32 content-center pt-3 md:min-h-33 md:pt-4">
        {canPlay && (
          <div className="grid grid-cols-2 gap-3">
            <Button
              variant="mint"
              disabled={blackjack.waiting}
              onKeyDown={(event) => {
                if (event.key === "Enter" && event.repeat) event.preventDefault();
              }}
              onClick={(event) => {
                lastHit.current = event.currentTarget;
                blackjack.move("hit");
              }}
            >
              {b.hit}
            </Button>
            <Button
              variant="pop"
              disabled={blackjack.waiting}
              onClick={() => blackjack.move("stand")}
            >
              {b.stand}
            </Button>
            <div className="col-span-2 grid">
              {doubleReason ? (
                <button
                  type="button"
                  disabled
                  className="grid min-h-13 place-content-center rounded-2xl bg-mist leading-5 font-semibold text-muted"
                >
                  {b.double} · {(own.bet * 2).toLocaleString(lang)}
                  <span className="text-sm font-medium">{doubleReason}</span>
                </button>
              ) : (
                <Button
                  variant="sky"
                  disabled={blackjack.waiting}
                  onClick={() => blackjack.move("double")}
                >
                  {b.double} · {(own.bet * 2).toLocaleString(lang)}
                </Button>
              )}
            </div>
          </div>
        )}
        <div
          role="status"
          className={`text-center font-semibold ${!canPlay && remaining > 0 ? "grid justify-items-center gap-2 rounded-2xl bg-mist p-3" : ""}`}
        >
          {own && own.bet > 0 && table.phase !== "dealing" && !result && (
            <span className="sr-only">{b.yourTotal(handValue(own.cards).total)}</span>
          )}
          {watching && b.watching}
          {own?.status === "skipped" && b.skipped}
          {own?.status === "out" && b.out}
          {own && own.bet > 0 && own.status !== "playing" && (
            <div
              className={`${own.status === "blackjack" ? "bg-sun" : own.status === "bust" ? "bg-danger text-white" : remaining ? "bg-white" : "bg-mist"} inline-flex rounded-full px-4 py-1 ${moving ? "motion-safe:animate-pop" : ""}`}
            >
              <HandStatus hand={own} doubled={doubled} />
            </div>
          )}
          {result && <Banner result={result} t={t} paying={frame.paying} />}
          {!canPlay && remaining > 0 && (
            <p className="flex items-center gap-2 text-sm text-muted">
              <ClockIcon />
              {b.playing(remaining)}
            </p>
          )}
        </div>
      </div>
    </>
  );
}

// This player's result, like trivia's reveal banner.
function Banner({ result, t, paying }: { result: HandResult; t: Messages; paying: boolean }) {
  let banner = {
    look: "bg-night",
    icon: <span aria-hidden="true">=</span>,
    text: t.blackjack.push,
  };
  if (result.change > 0) {
    banner = { look: "bg-mint-edge", icon: <CheckIcon />, text: t.blackjack.win(result.change) };
  } else if (result.change < 0) {
    banner = { look: "bg-danger", icon: <CrossIcon />, text: t.blackjack.lose(-result.change) };
  }
  return (
    <div
      className={`${banner.look} mt-2 flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-xl font-bold text-white ${paying ? "motion-safe:animate-pop" : ""}`}
    >
      {banner.icon}
      <span className="min-w-0 text-center">{banner.text}</span>
    </div>
  );
}
