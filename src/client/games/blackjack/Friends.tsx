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
      className={`${colour} ${small ? "rounded-md px-1 text-sm" : "rounded-full px-2.5 py-1 text-lg md:px-3 md:text-xl"} ${moving && total === 21 ? (natural ? "motion-safe:animate-natural" : "motion-safe:animate-bump") : ""} shrink-0 font-bold tabular-nums`}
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
    t: { blackjack: b },
  } = useLang();
  if (player.watching) return null;
  const id = player.id;
  const opening = table.bets[id];
  const hand = table.phase === "betting" ? undefined : table.hands[id];
  const change = table.phase === "dealer" ? table.results?.[id]?.change : undefined;
  const doubled = !!hand && hand.bet > opening;
  return (
    <span className="flex w-full flex-wrap items-center justify-between gap-x-1 gap-y-1 text-sm">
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
              {change > 0 ? `+${change}` : change < 0 ? `−${-change}` : "= 0"}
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
  const friends = players.filter((p) => p.id !== selfId);
  if (!friends.length) return null;
  const list = (
    <PlayerList
      compact
      scores
      players={friends}
      selfId={selfId}
      details={(player) => <Seat player={player} frame={frame} />}
    />
  );
  return (
    <div className="mt-2 md:hidden">
      {friends.length <= 2 ? (
        list
      ) : (
        <details className="group">
          <summary className="flex min-h-10 cursor-pointer list-none items-center gap-1 rounded-xl px-2 font-semibold text-muted">
            {b.friends} · {remaining ? b.playing(remaining) : friends.length}
            <span className="ml-auto group-open:rotate-180">
              <ChevronDownIcon size="size-5" />
            </span>
          </summary>
          {list}
        </details>
      )}
    </div>
  );
}
