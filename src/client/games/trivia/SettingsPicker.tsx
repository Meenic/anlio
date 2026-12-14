import {
  CATEGORIES,
  type CategoryId,
  QUESTION_COUNTS,
  TIME_LIMITS_MS,
  type TriviaSettings,
} from "../../../shared/games/trivia";
import { useLang } from "../../i18n/lang";
import { Select } from "../../ui/Select";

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
