import { useState } from "react";
import { handValue, type Hand } from "../../../shared/games/blackjack";
import type { Player } from "../../../shared/protocol";
import { useLang } from "../../i18n/lang";
import { ChevronDownIcon, CheckIcon } from "../../ui/icons";
import { PlayerList } from "../../ui/PlayerList";
import { Stake } from "./Chips";
import type { Frame } from "./timeline";
import { Cards } from "./PlayingCard";

export function Total({
  cards,
  small,
  moving,
}: {
  cards: Hand["cards"];
  small?: boolean;
  moving?: boolean;
}) {
  if (!cards.length) return <span className="w-10" />;
  const { total, soft } = handValue(cards);
  const bust = total > 21;
  const natural = total === 21 && cards.length === 2;
  const colour = bust
    ? "bg-danger text-white"
    : natural
      ? "bg-sun text-ink"
      : small
        ? "text-ink"
        : "bg-white text-ink";
  return (
    <span
      key={total}
      className={`${colour} ${small ? "rounded-md px-1 text-sm" : "relative z-20 rounded-full px-2.5 py-1 text-lg md:px-3 md:text-xl"} ${moving && total === 21 ? (natural ? "motion-safe:animate-natural" : "motion-safe:animate-bump") : ""} shrink-0 font-bold tabular-nums`}
    >
      {soft && total < 21 ? `${total - 10} / ${total}` : total}
    </span>
  );
}

export function HandStatus({ hand, doubled }: { hand: Hand; doubled: boolean }) {
  const {
    t: { blackjack: b },
  } = useLang();
  if (hand.status === "playing") return null;
  return (
    <span className="inline-flex items-center gap-1 font-semibold">
      {hand.status === "stood" && <CheckIcon size="size-4" />}
      {doubled && b.doubled}
      {doubled && hand.status === "bust" && " · "}
      {(!doubled || hand.status !== "stood") && b.status[hand.status]}
    </span>
  );
}

export function Seat({ frame, player }: { frame: Frame; player: Player }) {
  const { table } = frame;
  const {
    lang,
    t: { blackjack: b },
  } = useLang();
  if (player.watching) return null;
  const id = player.id;
  const opening = table.bets[id];
  const hand = table.phase === "betting" ? undefined : table.hands[id];
  const change = table.phase === "dealer" ? table.results?.[id]?.change : undefined;
  const doubled = !!hand && hand.bet > opening;
  return (
    <span className="flex w-full flex-wrap items-center justify-between gap-x-1 text-sm md:gap-y-1">
      {hand?.bet ? (
        <>
          <span className="flex min-w-0 flex-1 items-center gap-1">
            <Cards seat={id} frame={frame} cards={hand.cards} small />
            <Total cards={hand.cards} small moving={frame.moving.has(id)} />
          </span>
          <Stake amount={hand.bet} doubled={doubled} />
        </>
      ) : !hand && opening ? (
        <Stake amount={opening} />
      ) : (
        !hand && <span className="pl-10 text-muted">{player.score ? b.pending : b.status.out}</span>
      )}
      {hand && hand.status !== "playing" && (
        <span
          className={`${hand.status === "bust" ? "text-danger" : "text-muted"} flex w-full items-center justify-between gap-1`}
        >
          <HandStatus hand={hand} doubled={doubled} />
          {change !== undefined && (
            <span
              className={`${change < 0 ? "text-danger" : change > 0 ? "text-mint-edge" : "text-night"} font-bold`}
            >
              {change > 0
                ? `+${change.toLocaleString(lang)}`
                : change < 0
                  ? `−${(-change).toLocaleString(lang)}`
                  : "= 0"}
            </span>
          )}
        </span>
      )}
    </span>
  );
}

export function Friends({
  players,
  frame,
  selfId,
  remaining,
}: {
  players: Player[];
  frame: Frame;
  selfId: string;
  remaining: number;
}) {
  const {
    t: { blackjack: b },
  } = useLang();
  const [expanded, setExpanded] = useState(false);
  const friends = players.filter((p) => p.id !== selfId);
  if (!friends.length) return null;
  const two = friends.length === 2;
  return (
    <div className="mt-1 md:hidden">
      {friends.length > 1 && (
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
          className={`${two ? "[@media(min-height:50rem)]:hidden" : ""} flex min-h-11 w-full cursor-pointer items-center gap-1 rounded-xl px-2 font-semibold text-muted`}
        >
          {b.friends} · {remaining ? b.playing(remaining) : friends.length}
          <span className={`ml-auto ${expanded ? "rotate-180" : ""}`}>
            <ChevronDownIcon size="size-5" />
          </span>
        </button>
      )}
      <div
        className={
          friends.length === 1 || expanded
            ? ""
            : two
              ? "hidden [@media(min-height:50rem)]:block"
              : "hidden"
        }
      >
        <PlayerList
          compact
          scores
          players={friends}
          selfId={selfId}
          details={(player) => <Seat player={player} frame={frame} />}
        />
      </div>
    </div>
  );
}
