import { useState } from "react";
import { type BettingTable, MAX_BET, validBet } from "../../../shared/games/blackjack";
import type { Player } from "../../../shared/protocol";
import { useLang } from "../../i18n/lang";
import { Avatar } from "../../ui/Avatar";
import { Button } from "../../ui/Button";
import { TimerBar } from "../../ui/TimerBar";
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
  const max = Math.min(MAX_BET, balance);
  const shortcuts = [
    [b.clear, 0],
    [b.repeat, repeat ? previous : null],
    [b.max, max],
  ] as const;

  return (
    <>
      <TimerBar endsAt={table.endsAt} timeLimit={table.timeLimit} secondsUnit={b.secondsUnit} />
      <div className="mt-3 flex items-baseline justify-between gap-2">
        <h2 className="text-xl font-bold">{b.betting}</h2>
        <span className="font-semibold text-muted">{b.ready(ready, eligible.length)}</span>
      </div>
      {watching || !balance ? (
        <p className="mt-4 text-muted">{watching ? b.watching : b.out}</p>
      ) : (
        <div className="mt-3 grid gap-4">
          <div className="flex items-center justify-between gap-2 rounded-2xl bg-mist px-4 py-3 font-semibold">
            <span className="text-muted">{b.chips(balance)}</span>
            <span className="flex items-center gap-2 text-xl tabular-nums" role="status">
              {confirmed && <Stack />}
              {confirmed ? b.confirmed(confirmed) : b.bet(amount)}
            </span>
          </div>
          {confirmed ? (
            <p className="text-center font-semibold text-muted">{b.done}</p>
          ) : (
            <>
              <div className="flex justify-between gap-1 px-1">
                {chips.map(([value, colour]) => (
                  <button
                    key={value}
                    type="button"
                    disabled={waiting || amount + value > max}
                    aria-label={b.addChips(value)}
                    onClick={() => setAmount(amount + value)}
                    className={`${colour} grid size-14 cursor-pointer place-items-center rounded-full p-1 font-bold shadow-[0_4px_0] outline-offset-4 enabled:active:translate-y-0.5 disabled:opacity-40 motion-safe:transition-transform motion-safe:enabled:hover:-translate-y-0.5`}
                  >
                    <span className="grid size-full place-items-center rounded-full border-4 border-dashed border-white">
                      {value}
                    </span>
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
                    onClick={() => value !== null && setAmount(value)}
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
            </>
          )}
        </div>
      )}
      <ul className="mt-4 grid gap-2">
        {players
          .filter((p) => !p.watching && p.id !== selfId)
          .map((p) => (
            <li key={p.id} className="flex items-center gap-2">
              <Avatar name={p.name} colour={p.colour} small />
              <span className="min-w-0 flex-1 truncate font-medium">{p.name}</span>
              {p.away && <span className="text-sm text-muted">{t.players.away}</span>}
              {table.bets[p.id] ? (
                <span className="flex items-center gap-2 font-semibold">
                  <Stack />
                  {b.bet(table.bets[p.id])}
                </span>
              ) : (
                <span className="text-sm text-muted">{p.score ? b.pending : b.status.out}</span>
              )}
            </li>
          ))}
      </ul>
    </>
  );
}

function Stack() {
  return (
    <span
      aria-hidden="true"
      className="mb-1 h-2.5 w-5 rounded-[50%] border-2 border-sun-edge bg-sun shadow-[0_3px_var(--color-sun),0_5px_var(--color-sun-edge)]"
    />
  );
}
