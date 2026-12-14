import type { ErrorCode, GameKind, Player, Settings } from "../../../shared/protocol";
import { useLang } from "../../i18n/lang";
import type { Chat, ChatBubble } from "../../useRoom";
import { Button } from "../../ui/Button";
import { PlayerList } from "../../ui/PlayerList";
import { CopyButton } from "./CopyButton";
import { GamePicker } from "./GamePicker";
import { SettingsPicker as BlackjackSettingsPicker } from "../../games/blackjack/SettingsPicker";
import { blackjackSummary } from "../../games/blackjack/summary";
import { SettingsPicker as TriviaSettingsPicker } from "../../games/trivia/SettingsPicker";
import { triviaSummary } from "../../games/trivia/summary";

type Props = {
  room: string;
  connected: boolean;
  players: Player[];
  settings: Settings;
  error: ErrorCode | null;
  selfId: string;
  messages: Record<string, ChatBubble>;
  chat: Chat | undefined;
  onSettings: (settings: Settings) => void;
  onGame: (game: GameKind) => void;
  onStart: () => void;
};

export function Lobby({
  room,
  connected,
  players,
  settings,
  error,
  selfId,
  messages,
  chat,
  onSettings,
  onGame,
  onStart,
}: Props) {
  const shareLink = `${window.location.origin}/${room}`;
  const host = players.find((p) => p.isHost);
  const isHost = host?.id === selfId;
  const { t } = useLang();

  return (
    <>
      <p className="text-sm font-semibold text-muted">{t.lobby.shareLink}</p>
      <a
        href={shareLink}
        className="mt-1.5 block rounded-2xl bg-mist px-4 py-3 font-medium wrap-anywhere underline"
      >
        {shareLink}
      </a>
      <CopyButton link={shareLink} />
      {!connected && <p className="mt-3 text-muted">{t.lobby.connecting}</p>}
      {error && <p className="mt-3 text-danger">{t.errors[error]}</p>}

      {/* In the sidebar from md. */}
      <div className="mt-6 md:hidden">
        <PlayerList players={players} selfId={selfId} messages={messages} chat={chat} />
      </div>
      <div className="mt-6">
        {isHost ? (
          <div className="grid gap-4">
            <GamePicker game={settings.game} onChange={onGame} />
            {settings.game === "trivia" ? (
              <TriviaSettingsPicker settings={settings} onChange={onSettings} />
            ) : (
              <BlackjackSettingsPicker settings={settings} onChange={onSettings} />
            )}
          </div>
        ) : (
          <p className="font-semibold">
            {t.games[settings.game]} ·{" "}
            {settings.game === "trivia"
              ? triviaSummary(settings, t)
              : blackjackSummary(settings, t)}
          </p>
        )}
        {settings.game === "blackjack" && (
          <p className="mt-3 text-sm text-muted">{t.blackjack.rules}</p>
        )}
      </div>
      <div className="mt-6 grid">
        {isHost ? (
          <Button onClick={onStart}>{t.lobby.start}</Button>
        ) : (
          host && (
            <p className="text-center font-semibold text-muted">
              {t.lobby.waitingToStart(host.name)}
            </p>
          )
        )}
      </div>
    </>
  );
}
