import type { ReactNode } from "react";
import type { Player, Settings } from "../../../shared/protocol";
import type { Chat, ChatBubble } from "../../useRoom";
import { Button } from "../../ui/Button";
import { Card } from "../../ui/Card";
import { PlayerList } from "../../ui/PlayerList";
import { CopyButton } from "./CopyButton";
import { SettingsPicker, SettingsSummary } from "./SettingsPicker";

type Props = {
  room: string;
  connected: boolean;
  players: Player[];
  settings: Settings;
  error: string | null;
  selfId: string;
  messages: Record<string, ChatBubble>;
  chat: Chat | undefined;
  onSettings: (settings: Settings) => void;
  onStart: () => void;
  sidebar: ReactNode;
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
  sidebar,
}: Props) {
  const shareLink = `${window.location.origin}/${room}`;
  // The server's list always includes this player, so empty means it hasn't arrived yet.
  const joined = players.length > 0;
  const host = players.find((p) => p.isHost);
  const isHost = host?.id === selfId;

  return (
    <Card title={`Room ${room}`} sidebar={sidebar}>
      <p className="text-sm font-semibold text-muted">Share this link</p>
      <a
        href={shareLink}
        className="mt-1.5 block rounded-2xl bg-mist px-4 py-3 font-medium wrap-anywhere underline"
      >
        {shareLink}
      </a>
      <CopyButton link={shareLink} />
      {joined && !connected && <p className="mt-3 text-muted">Connecting…</p>}
      {error && <p className="mt-3 text-danger">{error}</p>}

      {joined && (
        <div className="motion-safe:animate-enter">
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
              <Button onClick={onStart}>Start game</Button>
            ) : (
              host && (
                <p className="text-center font-semibold text-muted">
                  Waiting for {host.name} to start
                </p>
              )
            )}
          </div>
        </div>
      )}
    </Card>
  );
}
