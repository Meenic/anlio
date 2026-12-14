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

export function Stake({ amount, doubled }: { amount: number; doubled?: boolean }) {
  const { t } = useLang();
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 font-bold tabular-nums">
      <span className="flex -space-x-2">
        {doubled && <Stack />}
        <Stack />
      </span>
      <span aria-hidden="true">{amount}</span>
      <span className="sr-only">{t.blackjack.bet(amount)}</span>
    </span>
  );
}
