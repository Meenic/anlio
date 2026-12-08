import { type Connection, Server, type WSMessage } from "partyserver";
import {
  type ClientMessage,
  NAME_MAX_LENGTH,
  type Player,
  type ServerMessage,
} from "../shared/protocol";

// Stored on the WebSocket attachment, so it survives hibernation.
type PlayerState = { name: string; joinedAt: number };

const MAX_MESSAGE_LENGTH = 1024;

export class Room extends Server {
  static options = { hibernate: true };

  onMessage(connection: Connection<PlayerState>, message: WSMessage) {
    const msg = parseClientMessage(message);
    if (!msg) {
      send(connection, { type: "error", message: "Invalid message" });
      return;
    }

    switch (msg.type) {
      case "join": {
        const name = cleanName(msg.name);
        if (!name) {
          send(connection, { type: "error", message: "Pick a nickname" });
          return;
        }
        connection.setState((prev) => ({
          name,
          joinedAt: prev?.joinedAt ?? Date.now(),
        }));
        this.broadcastState();
        return;
      }
    }
  }

  // getConnections() only yields open sockets, so the closed one is already gone.
  onClose() {
    this.broadcastState();
  }

  private broadcastState() {
    const joined: { id: string; state: PlayerState }[] = [];
    for (const conn of this.getConnections<PlayerState>()) {
      if (conn.state) joined.push({ id: conn.id, state: conn.state });
    }
    // The earliest player still connected is the host.
    joined.sort((a, b) => a.state.joinedAt - b.state.joinedAt);
    const players: Player[] = joined.map((p, i) => ({
      id: p.id,
      name: p.state.name,
      isHost: i === 0,
    }));

    const msg: ServerMessage = { type: "state", roomCode: this.name, players };
    this.broadcast(JSON.stringify(msg));
  }
}

function send(connection: Connection, msg: ServerMessage) {
  connection.send(JSON.stringify(msg));
}

function parseClientMessage(raw: WSMessage): ClientMessage | null {
  if (typeof raw !== "string" || raw.length > MAX_MESSAGE_LENGTH) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof data !== "object" || data === null) return null;
  const msg = data as Record<string, unknown>;
  if (msg.type === "join" && typeof msg.name === "string") {
    return { type: "join", name: msg.name };
  }
  return null;
}

function cleanName(raw: string): string {
  return raw
    .replace(/<[^>]*>/g, "") // tags
    .replace(/[<>\p{Cc}]/gu, "") // stray brackets, control chars
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, NAME_MAX_LENGTH)
    .trim();
}
