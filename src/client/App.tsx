import { useEffect, useRef, useState } from "react";
import { NEW_ROOM_PATH, ROOM_CODE_PATTERN } from "../shared/protocol";
import { Connecting } from "./screens/Connecting/Connecting";
import { type EnterAction, Home, type HomeFailure } from "./screens/Home/Home";
import { Room } from "./Room";
import { saveName, tabName } from "./storage";
import type { JoinFailure } from "./useRoom";

// The room code is the whole path, e.g. /ABCD.
function roomFromPath(): string | null {
  const code = window.location.pathname.slice(1).toUpperCase();
  return ROOM_CODE_PATTERN.test(code) ? code : null;
}

// Asks the server for a new room's code; null if it couldn't make one.
async function newRoom(): Promise<string | null> {
  try {
    const res = await fetch(NEW_ROOM_PATH, { method: "POST" });
    if (!res.ok) return null;
    const { code } = (await res.json()) as { code?: unknown };
    return typeof code === "string" && ROOM_CODE_PATTERN.test(code) ? code : null;
  } catch {
    return null;
  }
}

// `room` is null while Create waits for its code.
type Pending = { room: string | null; name: string; action: EnterAction };

export function App() {
  const [room, setRoom] = useState(roomFromPath);
  const [name, setName] = useState(tabName);
  // A Create or Join from Home, waiting for the room's first state.
  const [pending, setPending] = useState<Pending | null>(null);
  // The room's first state has arrived.
  const [ready, setReady] = useState(false);
  // Home shows instead of rejoining the room in the URL.
  const [held, setHeld] = useState(false);
  const [failure, setFailure] = useState<HomeFailure | null>(null);
  // Bumped by each Create, Cancel and history move, so a late code is dropped.
  const createId = useRef(0);
  // History moves so far.
  const [visit, setVisit] = useState(0);

  useEffect(() => {
    const onPop = () => {
      createId.current++;
      setPending(null);
      setReady(false);
      setHeld(false);
      setFailure(null);
      setVisit((v) => v + 1);
      setRoom(roomFromPath());
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const target = pending
    ? pending.room
      ? { room: pending.room, name: pending.name }
      : null
    : room && name && !held
      ? { room, name }
      : null;

  function join(code: string, nickname: string) {
    setFailure(null);
    setPending({ room: code, name: nickname, action: "join" });
  }

  async function create(nickname: string) {
    const id = ++createId.current;
    setFailure(null);
    setPending({ room: null, name: nickname, action: "create" });
    const code = await newRoom();
    if (id !== createId.current) return;
    if (code) {
      setPending({ room: code, name: nickname, action: "create" });
    } else {
      setPending(null);
      setFailure("createFailed");
    }
  }

  function cancel() {
    createId.current++;
    setPending(null);
    setHeld(true);
  }

  function onReady() {
    if (pending?.room) {
      if (pending.room !== room) window.history.pushState(null, "", `/${pending.room}`);
      saveName(pending.name);
      setRoom(pending.room);
      setName(pending.name);
      setPending(null);
      setHeld(false);
    }
    setReady(true);
  }

  function onFail(reason: JoinFailure) {
    if (target) setFailure({ room: target.room, reason });
    cancel();
  }

  return (
    <>
      {!ready &&
        (target && !pending ? (
          <Connecting
            key={`connecting:${target.room}:${visit}`}
            room={target.room}
            onCancel={cancel}
          />
        ) : (
          <Home
            room={room}
            name={name}
            pending={pending?.action ?? null}
            failure={failure}
            onJoin={join}
            onCreate={create}
            onCancel={cancel}
          />
        ))}
      {/* Keyed so another room or visit starts with its own token and state. */}
      {target && (
        <Room
          key={`${target.room}:${visit}`}
          room={target.room}
          name={target.name}
          onReady={onReady}
          onFail={onFail}
        />
      )}
    </>
  );
}
