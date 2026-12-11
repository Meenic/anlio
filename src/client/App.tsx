import { useEffect, useState } from "react";
import { ROOM_CODE_PATTERN } from "../shared/protocol";
import { Connecting } from "./screens/Connecting/Connecting";
import { type EnterAction, Home } from "./screens/Home/Home";
import { Room } from "./Room";
import { saveName, tabName } from "./storage";
import type { JoinFailure } from "./useRoom";

// The room code is the whole path, e.g. /ABCD.
function roomFromPath(): string | null {
  const code = window.location.pathname.slice(1).toUpperCase();
  return ROOM_CODE_PATTERN.test(code) ? code : null;
}

type Pending = { room: string; name: string; action: EnterAction };

export function App() {
  const [room, setRoom] = useState(roomFromPath);
  const [name, setName] = useState(tabName);
  // A Create or Join from Home, waiting for the room's first state.
  const [pending, setPending] = useState<Pending | null>(null);
  // The room's first state has arrived.
  const [ready, setReady] = useState(false);
  // Home shows instead of rejoining the room in the URL.
  const [held, setHeld] = useState(false);
  const [failure, setFailure] = useState<{ room: string; reason: JoinFailure } | null>(null);
  // History moves so far.
  const [visit, setVisit] = useState(0);

  useEffect(() => {
    const onPop = () => {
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

  const target = pending ?? (room && name && !held ? { room, name } : null);

  function enter(code: string, nickname: string, action: EnterAction) {
    setFailure(null);
    setPending({ room: code, name: nickname, action });
  }

  function cancel() {
    setPending(null);
    setHeld(true);
  }

  function onReady() {
    if (pending) {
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
            onEnter={enter}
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
