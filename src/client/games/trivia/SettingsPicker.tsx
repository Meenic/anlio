import type { ComponentProps } from "react";
import {
  CATEGORIES,
  type CategoryId,
  QUESTION_COUNTS,
  TIME_LIMITS_MS,
  type TriviaSettings,
} from "../../../shared/games/trivia";
import { useLang } from "../../i18n/lang";
import { ChevronDownIcon } from "../../ui/icons";

type Props = { settings: TriviaSettings; onChange: (settings: TriviaSettings) => void };

// The host's choices for the next game.
export function SettingsPicker({ settings, onChange }: Props) {
  const { t } = useLang();
  return (
    <div className="grid grid-cols-2 gap-3">
      <Select
        label={t.settings.questions}
        value={String(settings.count)}
        onChange={(e) => onChange({ ...settings, count: Number(e.target.value) })}
      >
        {QUESTION_COUNTS.map((n) => (
          <option key={n} value={String(n)}>
            {n}
          </option>
        ))}
      </Select>
      <Select
        label={t.settings.seconds}
        value={String(settings.timeLimit)}
        onChange={(e) => onChange({ ...settings, timeLimit: Number(e.target.value) })}
      >
        {TIME_LIMITS_MS.map((ms) => (
          <option key={ms} value={String(ms)}>
            {ms / 1000}
          </option>
        ))}
      </Select>
      <div className="col-span-2 grid">
        <Select
          label={t.settings.category}
          value={settings.category}
          onChange={(e) => onChange({ ...settings, category: e.target.value as CategoryId })}
        >
          {CATEGORIES.map((id) => (
            <option key={id} value={id}>
              {t.categories[id]}
            </option>
          ))}
        </Select>
      </div>
    </div>
  );
}

// What everyone but the host sees: "10 questions · 15 s each · Any category".
export function SettingsSummary({ settings }: { settings: TriviaSettings }) {
  const { count, timeLimit, category } = settings;
  const { t } = useLang();
  return (
    <p className="font-semibold">
      {t.settings.summary(count, timeLimit / 1000, t.categories[category])}
    </p>
  );
}

type SelectProps = Omit<ComponentProps<"select">, "className"> & { label: string };

// A labelled select, styled like Field.
function Select({ label, ...props }: SelectProps) {
  return (
    <label className="grid gap-1.5 text-sm font-semibold text-muted">
      {label}
      <span className="grid">
        <select
          className="col-start-1 row-start-1 cursor-pointer appearance-none rounded-2xl border-2 border-transparent bg-mist py-3 pr-12 pl-4 text-lg font-medium text-ink outline-none focus:border-sky"
          {...props}
        />
        <span className="pointer-events-none col-start-1 row-start-1 mr-4 self-center justify-self-end">
          <ChevronDownIcon size="size-5" />
        </span>
      </span>
    </label>
  );
}
