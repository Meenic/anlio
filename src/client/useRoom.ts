import usePartySocket from "partysocket/react";
import { useRef, useState } from "react";
import {
  type ClientMessage,
  DEFAULT_SETTINGS,
  PARTY,
  type Phase,
  type Player,
  type QuestionMessage,
  REPLACED_CLOSE_CODE,
  type ResultsMessage,
  type RevealMessage,
  ROOM_FULL_CLOSE_CODE,
  type ServerMessage,
  type Settings,
} from "../shared/protocol";
import { playSound } from "./sound";
import { rememberToken, tabToken } from "./storage";

// A question and when it ends on this page's performance.now() clock.
export type TimedQuestion = QuestionMessage & { endsAt: number };

export type RoomState = {
  connected: boolean;
  phase: Phase;
  players: Player[];
  // The next game's settings.
  settings: Settings;
  // The latest of each, or null before the first one arrives.
  question: TimedQuestion | null;
  reveal: RevealMessage | null;
  results: ResultsMessage | null;
  // This player's choice for the current question, or null.
  choice: number | null;
  error: string | null;
  // A newer connection took this seat, so this page stopped.
  replaced: boolean;
  // The room had no seat for this player, so this page stopped.
  full: boolean;
  // This player's public id, or "" until the server sends it.
  selfId: string;
  // A stand-in for this player shows until the server's welcome.
  standIn: boolean;
  changeSettings: (settings: Settings) => void;
  start: () => void;
  answer: (choice: number) => void;
  playAgain: () => void;
};

const shouldReconnectOnClose = (event: CloseEvent) =>
  event.code !== REPLACED_CLOSE_CODE && event.code !== ROOM_FULL_CLOSE_CODE;

const STAND_IN_ID = "stand-in";

// How the server lists a new room's first seat.
function standIn(name: string): Player {
  return {
    id: STAND_IN_ID,
    name,
    isHost: true,
    watching: false,
    away: false,
    answered: false,
    score: 0,
    colour: 0,
  };
}

// Owns the room's socket and keeps the latest state the server sent.
export function useRoom(room: string, name: string, created: boolean): RoomState {
  const [seat] = useState(() => tabToken(room));
  const [selfId, setSelfId] = useState(created ? STAND_IN_ID : "");
  const [replaced, setReplaced] = useState(false);
  const [full, setFull] = useState(false);
  const [phase, setPhase] = useState<Phase>("lobby");
  const [players, setPlayers] = useState<Player[]>(() => (created ? [standIn(name)] : []));
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [question, setQuestion] = useState<TimedQuestion | null>(null);
  const [reveal, setReveal] = useState<RevealMessage | null>(null);
  const [results, setResults] = useState<ResultsMessage | null>(null);
  const [answered, setAnswered] = useState<{ index: number; choice: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  // Held until welcome; null once sent.
  const early = useRef<ClientMessage[] | null>(created ? [] : null);

  const socket = usePartySocket({
    party: PARTY,
    room,
    shouldReconnectOnClose,
    onOpen() {
      setConnected(true);
      // Sent on every (re)connect, so the server always knows this player.
      sendNow({ type: "join", name, ...seat });
    },
    onClose(event) {
      setConnected(false);
      if (event.code === REPLACED_CLOSE_CODE) setReplaced(true);
      if (event.code === ROOM_FULL_CLOSE_CODE) setFull(true);
    },
    onMessage(event) {
      const msg = JSON.parse(event.data as string) as ServerMessage;
      switch (msg.type) {
        case "welcome":
          setSelfId(msg.id);
          setPlayers((ps) => ps.map((p) => (p.id === STAND_IN_ID ? { ...p, id: msg.id } : p)));
          rememberToken(room, seat.token);
          if (early.current) {
            const held = early.current;
            early.current = null;
            held.forEach(sendNow);
          }
          break;
        case "state":
          setPhase(msg.phase);
          setPlayers(msg.players);
          setSettings(msg.settings);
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

  function sendNow(msg: ClientMessage) {
    socket.send(JSON.stringify(msg));
  }

  function send(msg: ClientMessage) {
    if (early.current) early.current.push(msg);
    else sendNow(msg);
  }

  const choice = question && answered?.index === question.index ? answered.choice : null;

  return {
    connected,
    phase,
    players,
    settings,
    question,
    reveal,
    results,
    choice,
    error,
    replaced,
    full,
    selfId,
    standIn: selfId === STAND_IN_ID,
    // Shown straight away; the next state confirms or undoes it.
    changeSettings(s) {
      setSettings(s);
      send({ type: "settings", ...s });
    },
    start: () => send({ type: "start" }),
    answer(c) {
      if (!question || choice !== null) return;
      playSound("lockIn");
      setAnswered({ index: question.index, choice: c });
      send({ type: "answer", questionIndex: question.index, choice: c });
    },
    playAgain: () => send({ type: "playAgain" }),
  };
}
