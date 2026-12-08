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

// A question and when it ends on this page's performance.now() clock.
export type TimedQuestion = QuestionMessage & { endsAt: number };

export type RoomState = {
  connected: boolean;
  phase: Phase;
  players: Player[];
  // The latest of each, or null before the first one arrives.
  question: TimedQuestion | null;
  reveal: RevealMessage | null;
  results: ResultsMessage | null;
  // This player's choice for the current question, or null.
  choice: number | null;
  error: string | null;
  selfId: string;
  start: () => void;
  answer: (choice: number) => void;
  playAgain: () => void;
};

// Owns the room's socket and keeps the latest state the server sent.
export function useRoom(room: string, name: string): RoomState {
  const [phase, setPhase] = useState<Phase>("lobby");
  const [players, setPlayers] = useState<Player[]>([]);
  const [question, setQuestion] = useState<TimedQuestion | null>(null);
  const [reveal, setReveal] = useState<RevealMessage | null>(null);
  const [results, setResults] = useState<ResultsMessage | null>(null);
  const [answered, setAnswered] = useState<{ index: number; choice: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);

  const socket = usePartySocket({
    party: PARTY,
    room,
    onOpen() {
      setConnected(true);
      // Sent on every (re)connect, so the server always knows this player.
      send({ type: "join", name });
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
          if (msg.phase === "lobby") setAnswered(null);
          break;
        case "question":
          setQuestion({ ...msg, endsAt: performance.now() + msg.timeLeft });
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

  function send(msg: ClientMessage) {
    socket.send(JSON.stringify(msg));
  }

  const choice = question && answered?.index === question.index ? answered.choice : null;

  return {
    connected,
    phase,
    players,
    question,
    reveal,
    results,
    choice,
    error,
    selfId: socket.id,
    start: () => send({ type: "start" }),
    answer(c) {
      if (!question || choice !== null) return;
      setAnswered({ index: question.index, choice: c });
      send({ type: "answer", questionIndex: question.index, choice: c });
    },
    playAgain: () => send({ type: "playAgain" }),
  };
}
