import usePartySocket from "partysocket/react";
import { useState } from "react";
import { type ClientMessage, PARTY, type Player, type ServerMessage } from "../shared/protocol";

type Props = { room: string; name: string };

export function Lobby({ room, name }: Props) {
  const [players, setPlayers] = useState<Player[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);

  const socket = usePartySocket({
    party: PARTY,
    room,
    onOpen() {
      setConnected(true);
      // Sent on every (re)connect, so the server always knows this player.
      const join: ClientMessage = { type: "join", name };
      socket.send(JSON.stringify(join));
    },
    onClose() {
      setConnected(false);
    },
    onMessage(event) {
      const msg = JSON.parse(event.data as string) as ServerMessage;
      if (msg.type === "state") {
        setPlayers(msg.players);
        setError(null);
      } else if (msg.type === "error") {
        setError(msg.message);
      }
    },
  });

  const shareLink = `${window.location.origin}/${room}`;

  return (
    <main className="card">
      <h1>Room {room}</h1>
      <p className="share">
        Share: <a href={shareLink}>{shareLink}</a>
      </p>
      {!connected && <p className="status">Connecting…</p>}
      {error && <p className="error">{error}</p>}

      <h2>Players ({players.length})</h2>
      <ul className="players">
        {players.map((p) => (
          <li key={p.id}>
            {p.name}
            {p.id === socket.id && " (you)"}
            {p.isHost && <span className="badge">host</span>}
          </li>
        ))}
      </ul>
    </main>
  );
}
