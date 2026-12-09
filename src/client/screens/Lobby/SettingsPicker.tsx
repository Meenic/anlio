import type { ComponentProps } from "react";
import {
  CATEGORIES,
  type CategoryId,
  DIFFICULTIES,
  type DifficultyId,
  QUESTION_COUNTS,
  type Settings,
  TIME_LIMITS_MS,
} from "../../../shared/protocol";
import { ChevronDownIcon } from "../../ui/icons";

type Props = { settings: Settings; onChange: (settings: Settings) => void };

// The host's choices for the next game.
export function SettingsPicker({ settings, onChange }: Props) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <Select
        label="Questions"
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
        label="Seconds each"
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
          label="Category"
          value={settings.category}
          onChange={(e) => onChange({ ...settings, category: e.target.value as CategoryId })}
        >
          {CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </Select>
      </div>
      <div className="col-span-2 grid">
        <Select
          label="Difficulty"
          value={settings.difficulty}
          onChange={(e) => onChange({ ...settings, difficulty: e.target.value as DifficultyId })}
        >
          {DIFFICULTIES.map((d) => (
            <option key={d.id} value={d.id}>
              {d.label}
            </option>
          ))}
        </Select>
      </div>
    </div>
  );
}

// What everyone but the host sees: "10 questions · 15 s each · Any category · Easy".
export function SettingsSummary({ settings }: { settings: Settings }) {
  const { count, timeLimit, category, difficulty } = settings;
  const categoryLabel = CATEGORIES.find((c) => c.id === category)?.label ?? category;
  const difficultyLabel = DIFFICULTIES.find((d) => d.id === difficulty)?.label ?? difficulty;
  return (
    <p className="font-semibold">
      {count} questions · {timeLimit / 1000} s each · {categoryLabel} · {difficultyLabel}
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
