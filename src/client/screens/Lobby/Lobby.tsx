import type { Player } from "../../../shared/protocol";
import { Button } from "../../ui/Button";
import { Card } from "../../ui/Card";

type Props = {
  room: string;
  connected: boolean;
  players: Player[];
  error: string | null;
  selfId: string;
  onStart: () => void;
};

// By position in the list, so the first four players never share a colour.
const AVATAR_COLOURS = ["bg-pop", "bg-sun", "bg-mint", "bg-sky"];

export function Lobby({ room, connected, players, error, selfId, onStart }: Props) {
  const shareLink = `${window.location.origin}/${room}`;
  // The server's list always includes this player, so empty means it hasn't arrived yet.
  const joined = players.length > 0;
  const host = players.find((p) => p.isHost);

  return (
    <Card title={`Room ${room}`}>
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
          <h2 className="mt-6 mb-3 text-lg font-bold">Players ({players.length})</h2>
          <ul className="grid gap-3">
            {players.map((p, i) => (
              <li key={p.id} className="flex items-center gap-3">
                <span
                  className={`${AVATAR_COLOURS[i % AVATAR_COLOURS.length]} grid size-10 shrink-0 place-items-center rounded-full font-bold text-ink`}
                >
                  {p.name.slice(0, 1).toUpperCase()}
                </span>
                <span className="min-w-0 flex-1 truncate font-medium">
                  {p.name}
                  {p.id === selfId && <span className="text-muted"> (you)</span>}
                  {p.away && <span className="text-muted"> (away)</span>}
                </span>
                {p.isHost && (
                  <span className="rounded-full bg-sun px-2.5 py-0.5 text-xs font-bold">host</span>
                )}
              </li>
            ))}
          </ul>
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
