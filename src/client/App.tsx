import { useEffect, useState } from "react";
import { ROOM_CODE_PATTERN } from "../shared/protocol";
import { Home } from "./screens/Home/Home";
import { Room } from "./Room";
import { saveName, tabName } from "./storage";

// The room code is the whole path, e.g. /ABCD.
function roomFromPath(): string | null {
  const code = window.location.pathname.slice(1).toUpperCase();
  return ROOM_CODE_PATTERN.test(code) ? code : null;
}

export function App() {
  const [room, setRoom] = useState(roomFromPath);
  const [name, setName] = useState(tabName);
  const [createdRoom, setCreatedRoom] = useState<string | null>(null);

  useEffect(() => {
    const onPop = () => {
      setCreatedRoom(null);
      setRoom(roomFromPath());
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  function enter(code: string, nickname: string, created: boolean) {
    saveName(nickname);
    window.history.pushState(null, "", `/${code}`);
    setCreatedRoom(created ? code : null);
    setRoom(code);
    setName(nickname);
  }

  // Keyed so another room starts with its own token and state.
  if (room && name)
    return <Room key={room} room={room} name={name} created={createdRoom === room} />;
  return <Home room={room} onEnter={enter} />;
}
