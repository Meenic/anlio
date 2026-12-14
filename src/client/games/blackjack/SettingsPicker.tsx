import {
  type BlackjackSettings,
  ROUND_COUNTS,
  ROUND_TIMES_MS,
} from "../../../shared/games/blackjack";
import { useLang } from "../../i18n/lang";
import { Select } from "../../ui/Select";

type Props = { settings: BlackjackSettings; onChange: (settings: BlackjackSettings) => void };

// The host's choices for the next game.
export function SettingsPicker({ settings, onChange }: Props) {
  const { t } = useLang();
  return (
    <div className="grid grid-cols-2 gap-3">
      <Select
        label={t.blackjack.rounds}
        value={String(settings.rounds)}
        onChange={(e) => onChange({ ...settings, rounds: Number(e.target.value) })}
      >
        {ROUND_COUNTS.map((n) => (
          <option key={n} value={String(n)}>
            {n}
          </option>
        ))}
      </Select>
      <Select
        label={t.blackjack.seconds}
        value={String(settings.timeLimit)}
        onChange={(e) => onChange({ ...settings, timeLimit: Number(e.target.value) })}
      >
        {ROUND_TIMES_MS.map((ms) => (
          <option key={ms} value={String(ms)}>
            {ms / 1000}
          </option>
        ))}
      </Select>
    </div>
  );
}
