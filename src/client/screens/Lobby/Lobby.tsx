import type { ReactNode } from "react";
import type { Player } from "../../../shared/protocol";
import { Button } from "../../ui/Button";
import { Card } from "../../ui/Card";
import { PlayerList } from "../../ui/PlayerList";

type Props = {
  room: string;
  connected: boolean;
  players: Player[];
  error: string | null;
  selfId: string;
  onStart: () => void;
  sidebar: ReactNode;
};

export function Lobby({ room, connected, players, error, selfId, onStart, sidebar }: Props) {
  const shareLink = `${window.location.origin}/${room}`;
  // The server's list always includes this player, so empty means it hasn't arrived yet.
  const joined = players.length > 0;
  const host = players.find((p) => p.isHost);

  return (
    <Card title={`Room ${room}`} sidebar={sidebar}>
      <p className="text-sm font-semibold text-muted">Share this link</p>
      <a
        href={shareLink}
        className="mt-1.5 block rounded-2xl bg-mist px-4 py-3 font-medium wrap-anywhere underline"
      >
        {shareLink}
      </a>
      {joined && !connected && <p className="mt-3 text-muted">Connecting…</p>}
      {error && <p className="mt-3 text-danger">{error}</p>}

      {joined && (
        <>
          {/* In the sidebar from md. */}
          <div className="mt-6 md:hidden">
            <PlayerList players={players} selfId={selfId} />
          </div>
          <div className="mt-6 grid">
            {host?.id === selfId ? (
              <Button onClick={onStart}>Start game</Button>
            ) : (
              host && (
                <p className="text-center font-semibold text-muted">
                  Waiting for {host.name} to start
                </p>
              )
            )}
          </div>
        </>
      )}
    </Card>
  );
}
