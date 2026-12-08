import usePartySocket from "partysocket/react";
import { useState } from "react";
import {
  type ClientMessage,
  PARTY,
  type Phase,
  type Player,
  type QuestionMessage,
  type ResultsMessage,
  type RevealMessage,
  type ServerMessage,
} from "../shared/protocol";

export type RoomState = {
  connected: boolean;
  phase: Phase;
  players: Player[];
  // The latest of each, or null before the first one arrives.
  question: QuestionMessage | null;
  reveal: RevealMessage | null;
  results: ResultsMessage | null;
  error: string | null;
  selfId: string;
};

// Owns the room's socket and keeps the latest state the server sent.
export function useRoom(room: string, name: string): RoomState {
  const [phase, setPhase] = useState<Phase>("lobby");
  const [players, setPlayers] = useState<Player[]>([]);
  const [question, setQuestion] = useState<QuestionMessage | null>(null);
  const [reveal, setReveal] = useState<RevealMessage | null>(null);
  const [results, setResults] = useState<ResultsMessage | null>(null);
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
      switch (msg.type) {
        case "state":
          setPhase(msg.phase);
          setPlayers(msg.players);
          setError(null);
          break;
        case "question":
          setQuestion(msg);
          break;
        case "reveal":
          setReveal(msg);
          break;
        case "results":
          setResults(msg);
          break;
        case "error":
          setError(msg.message);
          break;
      }
    },
  });

  return { connected, phase, players, question, reveal, results, error, selfId: socket.id };
}
