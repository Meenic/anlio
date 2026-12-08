import { type SubmitEvent, useState } from "react";
import { NAME_MAX_LENGTH, ROOM_CODE_PATTERN } from "../shared/protocol";
import { savedName } from "./storage";

const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ"; // no I or O

function newRoomCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(4));
  return Array.from(bytes, (b) => LETTERS[b % LETTERS.length]).join("");
}

type Props = {
  room: string | null; // set when the player opened a share link
  onEnter: (room: string, name: string) => void;
};

export function Home({ room, onEnter }: Props) {
  const [name, setName] = useState(savedName);
  const [code, setCode] = useState(room ?? "");

  const nickname = name.trim();
  const joinCode = code.trim().toUpperCase();

  function join(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (nickname && ROOM_CODE_PATTERN.test(joinCode)) onEnter(joinCode, nickname);
  }

  return (
    <main className="card">
      <h1>Anlio</h1>
      <form onSubmit={join}>
        <label>
          Nickname
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={NAME_MAX_LENGTH}
            placeholder="Your name"
            autoFocus
          />
        </label>

        {!room && (
          <button
            type="button"
            disabled={!nickname}
            onClick={() => onEnter(newRoomCode(), nickname)}
          >
            Create room
          </button>
        )}

        <label>
          Room code
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            maxLength={6}
            placeholder="ABCD"
            autoCapitalize="characters"
          />
        </label>
        <button type="submit" disabled={!nickname || !ROOM_CODE_PATTERN.test(joinCode)}>
          Join room
        </button>
      </form>
    </main>
  );
}
