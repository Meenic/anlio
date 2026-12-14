import { GAME_KINDS, type GameKind } from "../../../shared/protocol";
import { useLang } from "../../i18n/lang";

const ICONS: Record<GameKind, string> = { trivia: "❓", blackjack: "🃏" };

type Props = { game: GameKind; onChange: (game: GameKind) => void };

// The host's pick of game: one segment per game, as radio buttons.
export function GamePicker({ game, onChange }: Props) {
  const { t } = useLang();
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-muted">{t.lobby.game}</legend>
      <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-2xl bg-mist p-1">
        {GAME_KINDS.map((kind) => (
          <label
            key={kind}
            className="grid cursor-pointer justify-items-center rounded-xl px-2 py-2 font-semibold whitespace-nowrap tap-highlight-none has-checked:bg-night has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-sky"
          >
            <input
              type="radio"
              name="game"
              value={kind}
              checked={kind === game}
              onChange={() => onChange(kind)}
              className="sr-only"
            />
            <span aria-hidden="true" className="text-2xl">
              {ICONS[kind]}
            </span>
            {t.games[kind]}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
