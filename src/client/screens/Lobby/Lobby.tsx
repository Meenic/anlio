import type { ErrorCode, Player, Settings } from "../../../shared/protocol";
import { useLang } from "../../i18n/lang";
import type { Chat, ChatBubble } from "../../useRoom";
import { Button } from "../../ui/Button";
import { PlayerList } from "../../ui/PlayerList";
import { CopyButton } from "./CopyButton";
import { SettingsPicker, SettingsSummary } from "../../games/trivia/SettingsPicker";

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
          <SettingsPicker settings={settings} onChange={onSettings} />
        ) : (
          <SettingsSummary settings={settings} />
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
