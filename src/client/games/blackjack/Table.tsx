import {
  type Hand,
  type HandResult,
  type HandTable,
  handValue,
} from "../../../shared/games/blackjack";
import type { Player } from "../../../shared/protocol";
import type { Messages } from "../../i18n/en";
import { useLang } from "../../i18n/lang";
import { Avatar } from "../../ui/Avatar";
import { Button } from "../../ui/Button";
import { CheckIcon, ClockIcon, CrossIcon } from "../../ui/icons";
import { TimerBar } from "../../ui/TimerBar";
import { Cards } from "./PlayingCard";
import type { BlackjackState } from "./state";

type Props = {
  table: HandTable & { endsAt: number };
  blackjack: BlackjackState;
  players: Player[];
  selfId: string;
  watching: boolean;
};

// The dealer, this player's hand and moves, then everyone else's hands.
export function Table({ table, blackjack, players, selfId, watching }: Props) {
  const { t } = useLang();
  const dealerTurn = table.phase === "dealer";
  const own = table.hands[selfId];
  const chips = players.find((p) => p.id === selfId)?.score ?? 0;
  const others = players.filter((p) => p.id !== selfId && table.hands[p.id]);
  const othersLeft = players.some((p) => p.id !== selfId && !p.watching && !p.away && !p.answered);

  return (
    <>
      {!dealerTurn && <TimerBar endsAt={table.endsAt} timeLimit={table.timeLimit} />}

      <section className="mt-5">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-bold">{t.blackjack.dealer}</h2>
          <Total cards={table.dealer} t={t} />
        </div>
        <div className="mt-2">
          <Cards cards={table.dealer} hidden={!dealerTurn} />
        </div>
      </section>

      {own && own.bet > 0 && (
        <section className="mt-5 rounded-2xl bg-mist p-3">
          <div className="flex items-baseline justify-between gap-3 text-sm font-semibold text-muted">
            <span>
              {t.blackjack.you} · {t.blackjack.chips(chips)}
            </span>
            <span>{t.blackjack.bet(own.bet)}</span>
          </div>
          <div className="mt-2 flex items-end justify-between gap-3">
            <Cards cards={own.cards} />
            <Total cards={own.cards} t={t} big />
          </div>
        </section>
      )}

      {dealerTurn && own && table.results?.[selfId] && (
        <Banner hand={own} result={table.results[selfId]} t={t} />
      )}

      {!dealerTurn && own?.status === "playing" && !watching && (
        <div className="mt-4 grid grid-cols-2 gap-3">
          <Button variant="mint" disabled={blackjack.waiting} onClick={() => blackjack.move("hit")}>
            {t.blackjack.hit}
          </Button>
          <Button
            variant="pop"
            disabled={blackjack.waiting}
            onClick={() => blackjack.move("stand")}
          >
            {t.blackjack.stand}
          </Button>
          <div className="col-span-2 grid">
            <Button
              variant="sky"
              disabled={blackjack.waiting || own.cards.length !== 2 || chips < own.bet * 2}
              onClick={() => blackjack.move("double")}
            >
              {t.blackjack.double}
            </Button>
          </div>
        </div>
      )}

      {!dealerTurn && own && own.status !== "playing" && own.bet > 0 && othersLeft && (
        <p className="mt-4 text-center font-semibold text-muted">{t.blackjack.done}</p>
      )}
      {own?.status === "skipped" && (
        <p className="mt-5 text-center font-semibold text-muted">{t.blackjack.skipped}</p>
      )}
      {own?.status === "out" && (
        <p className="mt-5 text-center font-semibold text-muted">{t.blackjack.out}</p>
      )}
      {watching && (
        <p className="mt-5 text-center font-semibold text-muted">{t.blackjack.watching}</p>
      )}

      {others.length > 0 && (
        <ul className="mt-5 grid gap-2">
          {others.map((p) => (
            <OtherHand
              key={p.id}
              player={p}
              hand={table.hands[p.id]}
              change={table.results?.[p.id]?.change}
              t={t}
            />
          ))}
        </ul>
      )}
    </>
  );
}

function Total({ cards, t, big }: { cards: Hand["cards"]; t: Messages; big?: boolean }) {
  if (cards.length === 0) return null;
  const { total, soft } = handValue(cards);
  return (
    <span className={`font-bold tabular-nums ${big ? "text-xl" : ""}`}>
      {t.blackjack.total(total, soft && total < 21)}
    </span>
  );
}

// This player's result, like trivia's reveal banner.
function Banner({ hand, result, t }: { hand: Hand; result: HandResult; t: Messages }) {
  let banner = { look: "bg-night", icon: <ClockIcon />, text: t.blackjack.push };
  if (result.change > 0) {
    const text = result.outcome === "blackjack" ? t.blackjack.blackjack : t.blackjack.win;
    banner = { look: "bg-mint-edge", icon: <CheckIcon />, text: text(result.change) };
  } else if (result.change < 0) {
    const text = hand.status === "bust" ? t.blackjack.bust : t.blackjack.lose;
    banner = { look: "bg-danger", icon: <CrossIcon />, text: text(-result.change) };
  }
  return (
    <div
      className={`${banner.look} mt-4 flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-xl font-bold text-white motion-safe:animate-pop`}
    >
      {banner.icon}
      <span className="min-w-0 text-center">{banner.text}</span>
    </div>
  );
}

type OtherProps = { player: Player; hand: Hand; change?: number; t: Messages };

// Another player's hand: avatar, name, status, cards and total.
function OtherHand({ player, hand, change, t }: OtherProps) {
  const status = hand.status === "playing" ? null : t.blackjack.status[hand.status];
  return (
    <li className="flex items-center gap-3">
      <Avatar name={player.name} colour={player.colour} small />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-2">
          <span className="truncate font-medium">{player.name}</span>
          {change !== undefined && change !== 0 && (
            <span className="text-sm font-semibold text-muted motion-safe:animate-pop">
              {change > 0 ? `+${change}` : `−${-change}`}
            </span>
          )}
        </span>
        <span className="block text-sm text-muted">
          {[hand.bet > 0 && t.blackjack.bet(hand.bet), status].filter(Boolean).join(" · ")}
        </span>
      </span>
      <Cards cards={hand.cards} small />
      <span className="w-14 shrink-0 text-right">
        <Total cards={hand.cards} t={t} />
      </span>
    </li>
  );
}
