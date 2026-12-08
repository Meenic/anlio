import { type Connection, Server, type WSMessage } from "partyserver";
import {
  type ClientMessage,
  NAME_MAX_LENGTH,
  OPTION_COUNT,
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
      case "start": {
        if (!this.isHost(connection)) {
          send(connection, { type: "error", message: "Only the host can start the game" });
          return;
        }
        // TODO(room state): start the first question.
        return;
      }
      case "answer": {
        // TODO(room state): record the answer.
        return;
      }
      case "playAgain": {
        if (!this.isHost(connection)) {
          send(connection, { type: "error", message: "Only the host can start a new game" });
          return;
        }
        // TODO(room state): go back to the lobby.
        return;
      }
    }
  }

  // getConnections() only yields open sockets, so the closed one is already gone.
  onClose() {
    this.broadcastState();
  }

  // Joined players in join order. The first one is the host.
  private players(): Player[] {
    const joined: { id: string; state: PlayerState }[] = [];
    for (const conn of this.getConnections<PlayerState>()) {
      if (conn.state) joined.push({ id: conn.id, state: conn.state });
    }
    joined.sort((a, b) => a.state.joinedAt - b.state.joinedAt);
    return joined.map((p, i) => ({ id: p.id, name: p.state.name, isHost: i === 0 }));
  }

  private isHost(connection: Connection): boolean {
    return this.players()[0]?.id === connection.id;
  }

  private broadcastState() {
    const msg: ServerMessage = { type: "state", roomCode: this.name, players: this.players() };
    this.broadcast(JSON.stringify(msg));
  }
}

function send(connection: Connection, msg: ServerMessage) {
  connection.send(JSON.stringify(msg));
}

// Checks type and shape, and keeps only the known fields.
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
  switch (msg.type) {
    case "join":
      return typeof msg.name === "string" ? { type: "join", name: msg.name } : null;
    case "start":
      return { type: "start" };
    case "answer": {
      const { questionIndex, choice } = msg;
      if (!isIntInRange(questionIndex, 0, Number.MAX_SAFE_INTEGER)) return null;
      if (!isIntInRange(choice, 0, OPTION_COUNT - 1)) return null;
      return { type: "answer", questionIndex, choice };
    }
    case "playAgain":
      return { type: "playAgain" };
    default:
      return null;
  }
}

function isIntInRange(value: unknown, min: number, max: number): value is number {
  return Number.isInteger(value) && (value as number) >= min && (value as number) <= max;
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
