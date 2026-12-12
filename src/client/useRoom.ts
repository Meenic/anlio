import usePartySocket from "partysocket/react";
import { useRef, useState } from "react";
import {
  CHAT_GAP_MS,
  type ChatId,
  type ClientMessage,
  DEFAULT_SETTINGS,
  type ErrorCode,
  PARTY,
  type Phase,
  type Player,
  type QuestionMessage,
  REPLACED_CLOSE_CODE,
  type ResultsMessage,
  type RevealMessage,
  ROOM_FULL_CLOSE_CODE,
  ROOM_NOT_FOUND_CLOSE_CODE,
  type ServerMessage,
  type Settings,
} from "../shared/protocol";
import { playSound } from "./sound";
import { rememberToken, saveChatUsed, savedChatUsed, tabToken } from "./storage";

// How long a chat message shows beside its sender.
const CHAT_SHOW_MS = 3_000;

// A chat message on screen. `key` is new for each message, so a repeat replays its animation.
export type ChatBubble = { id: ChatId; key: number };

// What a player who may chat gets: sending, and whether to show the hint badge.
export type Chat = {
  send: (id: ChatId) => void;
  // Within CHAT_GAP_MS of this player's last message.
  resting: boolean;
  // This browser hasn't sent a message yet.
  hint: boolean;
};

// A question and when it ends on this page's performance.now() clock.
export type TimedQuestion = QuestionMessage & { endsAt: number };

// Why the room couldn't be joined, before its first state.
export type JoinFailure =
  | { kind: "full" }
  | { kind: "notFound" }
  | { kind: "error"; code: ErrorCode };

type Callbacks = {
  // The room's first state has arrived.
  onReady: () => void;
  onFail: (reason: JoinFailure) => void;
};

export type RoomState = {
  // The room's first state has arrived.
  ready: boolean;
  connected: boolean;
  phase: Phase;
  players: Player[];
  // The next game's settings.
  settings: Settings;
  // The latest of each, or null before the first one arrives.
  question: TimedQuestion | null;
  reveal: RevealMessage | null;
  results: ResultsMessage | null;
  // Player id to the chat message showing beside them.
  messages: Record<string, ChatBubble>;
  // This player's choice for the current question, or null.
  choice: number | null;
  error: ErrorCode | null;
  // A newer connection took this seat, so this page stopped.
  replaced: boolean;
  // The room had no seat for this player, so this page stopped.
  full: boolean;
  // Nobody created this room, or it cleared, so this page stopped.
  notFound: boolean;
  // This player's public id, or "" until the server sends it.
  selfId: string;
  changeSettings: (settings: Settings) => void;
  start: () => void;
  answer: (choice: number) => void;
  playAgain: () => void;
  chat: Chat;
};

const STOP_CLOSE_CODES = [REPLACED_CLOSE_CODE, ROOM_FULL_CLOSE_CODE, ROOM_NOT_FOUND_CLOSE_CODE];
const shouldReconnectOnClose = (event: CloseEvent) => !STOP_CLOSE_CODES.includes(event.code);

// Owns the room's socket and keeps the latest state the server sent.
export function useRoom(room: string, name: string, { onReady, onFail }: Callbacks): RoomState {
  const [seat] = useState(() => tabToken(room));
  const [ready, setReady] = useState(false);
  const readyNow = useRef(false);
  const [selfId, setSelfId] = useState("");
  const [replaced, setReplaced] = useState(false);
  const [full, setFull] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [phase, setPhase] = useState<Phase>("lobby");
  const [players, setPlayers] = useState<Player[]>([]);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [question, setQuestion] = useState<TimedQuestion | null>(null);
  const [reveal, setReveal] = useState<RevealMessage | null>(null);
  const [results, setResults] = useState<ResultsMessage | null>(null);
  const [answered, setAnswered] = useState<{ index: number; choice: number } | null>(null);
  const [error, setError] = useState<ErrorCode | null>(null);
  const [connected, setConnected] = useState(false);
  const [messages, setMessages] = useState<Record<string, ChatBubble>>({});
  const chatKey = useRef(0);
  const [chatResting, setChatResting] = useState(false);
  const [chatHint, setChatHint] = useState(() => !savedChatUsed());

  const socket = usePartySocket({
    party: PARTY,
    room,
    shouldReconnectOnClose,
    onOpen() {
      setConnected(true);
      // Sent on every (re)connect, so the server always knows this player.
      send({ type: "join", name, ...seat });
    },
    onClose(event) {
      setConnected(false);
      if (event.code === REPLACED_CLOSE_CODE) setReplaced(true);
      if (event.code === ROOM_FULL_CLOSE_CODE) {
        if (readyNow.current) setFull(true);
        else onFail({ kind: "full" });
      }
      if (event.code === ROOM_NOT_FOUND_CLOSE_CODE) {
        if (readyNow.current) setNotFound(true);
        else onFail({ kind: "notFound" });
      }
    },
    onMessage(event) {
      const msg = JSON.parse(event.data as string) as ServerMessage;
      switch (msg.type) {
        case "welcome":
          setSelfId(msg.id);
          rememberToken(room, seat.token);
          break;
        case "state":
          setPhase(msg.phase);
          setPlayers(msg.players);
          setSettings(msg.settings);
          setError(null);
          if (msg.phase === "lobby") setAnswered(null);
          if (!readyNow.current) {
            readyNow.current = true;
            setReady(true);
            onReady();
          }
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
        case "chat": {
          const bubble = { id: msg.id, key: ++chatKey.current };
          setMessages((m) => ({ ...m, [msg.from]: bubble }));
          setTimeout(() => {
            setMessages((m) => {
              if (m[msg.from]?.key !== bubble.key) return m;
              const rest = { ...m };
              delete rest[msg.from];
              return rest;
            });
          }, CHAT_SHOW_MS);
          break;
        }
        case "error":
          if (readyNow.current) setError(msg.code);
          else onFail({ kind: "error", code: msg.code });
          break;
      }
    },
  });

  function send(msg: ClientMessage) {
    socket.send(JSON.stringify(msg));
  }

  const choice = question && answered?.index === question.index ? answered.choice : null;

  return {
    ready,
    connected,
    phase,
    players,
    settings,
    question,
    reveal,
    results,
    messages,
    choice,
    error,
    replaced,
    full,
    notFound,
    selfId,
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
    chat: {
      send(id) {
        if (chatResting) return;
        send({ type: "chat", id });
        saveChatUsed();
        setChatHint(false);
        setChatResting(true);
        setTimeout(() => setChatResting(false), CHAT_GAP_MS);
      },
      resting: chatResting,
      hint: chatHint,
    },
  };
}
