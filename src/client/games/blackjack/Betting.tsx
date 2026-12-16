import { useRef, useState } from "react";
import { type BettingTable, MAX_BET, validBet } from "../../../shared/games/blackjack";
import type { Player } from "../../../shared/protocol";
import { useLang } from "../../i18n/lang";
import { playSound } from "../../sound";
import { Button } from "../../ui/Button";
import { CheckIcon } from "../../ui/icons";
import { Chip, Stake } from "./Chips";
import { Shoe } from "./PlayingCard";
import type { BlackjackState } from "./state";

const chips = [
  [10, "bg-mint shadow-mint-edge"],
  [50, "bg-sky shadow-sky-edge"],
  [100, "bg-sun shadow-sun-edge"],
  [250, "bg-pop shadow-pop-edge"],
] as const;

type Props = Pick<BlackjackState, "bet" | "waiting"> & {
  table: BettingTable & { endsAt: number };
  players: Player[];
  selfId: string;
  watching: boolean;
};

export function Betting({ table, players, selfId, watching, waiting, bet }: Props) {
  const { t } = useLang();
  const b = t.blackjack;
  const balance = players.find((p) => p.id === selfId)?.score ?? 0;
  const eligible = players.filter((p) => !p.watching && !p.away && p.score > 0);
  const ready = eligible.filter((p) => table.bets[p.id]).length;
  const confirmed = table.bets[selfId];
  const previous = table.previousBets[selfId];
  const repeat = validBet(previous, balance);
  const [amount, setAmount] = useState(repeat ? previous : Math.min(100, balance));
  const selected = confirmed ?? amount;
  const max = Math.min(MAX_BET, balance);
  const stake = useRef<HTMLSpanElement>(null);
  const shortcuts = [
    [b.clear, 0],
    [b.repeat, repeat ? previous : null],
    [b.max, max],
  ] as const;

  return (
    <>
      <div className="relative grid min-h-32 place-items-center gap-1 rounded-2xl bg-radial from-grape to-violet px-4 py-4 text-white inset-ring-2 inset-ring-chalk md:min-h-40 md:py-6">
        <Shoe />
        {watching || !balance ? (
          <p className="pr-12 font-semibold">{watching ? b.watching : b.out}</p>
        ) : (
          <>
            <span className="font-semibold">{b.chips(balance)}</span>
            <span
              ref={stake}
              tabIndex={-1}
              role="status"
              className="flex items-center gap-2 rounded-full bg-night px-5 py-2 text-2xl font-bold tabular-nums ring-2 ring-chalk outline-offset-2"
            >
              {selected ? <Stake amount={selected} /> : b.bet(0)}
            </span>
          </>
        )}
      </div>
      {watching || !balance || confirmed ? (
        <p
          className="mt-3 grid min-h-32 place-content-center justify-items-center gap-2 rounded-2xl bg-mist p-3 text-center font-semibold text-muted"
          role="status"
        >
          {confirmed && (
            <span className="flex items-center gap-2 rounded-full bg-mint px-4 py-2 text-ink motion-safe:animate-pop">
              <CheckIcon />
              {b.confirmed(confirmed)}
            </span>
          )}
          <span>{b.done}</span>
          <span className="text-sm">{b.ready(ready, eligible.length)}</span>
        </p>
      ) : (
        <div className="grid gap-4 pt-5">
          <div className="flex justify-around gap-1">
            {chips.map(([value, colour]) => (
              <button
                key={value}
                type="button"
                disabled={waiting || amount + value > max}
                aria-label={b.addChips(value)}
                onClick={(event) => {
                  const next = amount + value;
                  if (next + value > max && event.currentTarget.matches(":focus-visible"))
                    stake.current?.focus();
                  setAmount(next);
                  playSound("chip");
                }}
                className={`${colour} grid size-14 cursor-pointer place-items-center rounded-full p-1 font-bold shadow-[0_4px_0] outline-offset-4 disabled:opacity-40 motion-safe:transition-transform motion-safe:duration-125 motion-safe:enabled:hover:-translate-y-0.5 motion-safe:enabled:active:translate-y-0.5 md:size-16`}
              >
                <Chip value={value} />
              </button>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-2">
            {shortcuts.map(([label, value]) => (
              <button
                key={label}
                type="button"
                className="min-h-11 cursor-pointer rounded-xl bg-mist font-semibold enabled:hover:brightness-95 disabled:opacity-40"
                disabled={waiting || value === null || value === amount}
                onClick={(event) => {
                  if (value === null) return;
                  if (event.currentTarget.matches(":focus-visible")) stake.current?.focus();
                  setAmount(value);
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <Button
            variant="mint"
            disabled={waiting || !validBet(amount, balance)}
            onClick={() => bet(amount)}
          >
            {b.confirm(amount)}
          </Button>
          <p className="text-center font-semibold text-muted">{b.ready(ready, eligible.length)}</p>
        </div>
      )}
    </>
  );
}
