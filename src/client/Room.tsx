import { Lobby } from "./screens/Lobby/Lobby";
import { useRoom } from "./useRoom";

type Props = { room: string; name: string };

// Connects to the room and shows the screen for its current state.
export function Room({ room, name }: Props) {
  const state = useRoom(room, name);
  return <Lobby room={room} {...state} />;
}
