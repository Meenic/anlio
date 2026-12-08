import usePartySocket from "partysocket/react";
import { useState } from "react";
import { type ClientMessage, PARTY, type Player, type ServerMessage } from "../shared/protocol";

export type RoomState = {
  connected: boolean;
  players: Player[];
  error: string | null;
  selfId: string;
};

// Owns the room's socket and keeps the latest state the server sent.
export function useRoom(room: string, name: string): RoomState {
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

  return { connected, players, error, selfId: socket.id };
}
