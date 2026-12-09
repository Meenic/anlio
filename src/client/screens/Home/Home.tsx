import { type SubmitEvent, useState } from "react";
import { NAME_MAX_LENGTH, ROOM_CODE_PATTERN } from "../../../shared/protocol";
import { savedName } from "../../storage";
import { Button } from "../../ui/Button";
import { Card } from "../../ui/Card";
import { Field } from "../../ui/Field";

const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ"; // no I or O

function newRoomCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(4));
  return Array.from(bytes, (b) => LETTERS[b % LETTERS.length]).join("");
}

type Props = {
  room: string | null; // set when the player opened a share link
  onEnter: (room: string, name: string, created: boolean) => void;
};

export function Home({ room, onEnter }: Props) {
  const [name, setName] = useState(savedName);
  const [code, setCode] = useState(room ?? "");

  const nickname = name.trim();
  const joinCode = code.trim().toUpperCase();

  function join(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (nickname && ROOM_CODE_PATTERN.test(joinCode)) onEnter(joinCode, nickname, false);
  }

  return (
    <Card title="Anlio">
      <form onSubmit={join} className="grid gap-4">
        <Field
          label="Nickname"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={NAME_MAX_LENGTH}
          placeholder="Your name"
          autoFocus
        />

        {!room && (
          <>
            <Button disabled={!nickname} onClick={() => onEnter(newRoomCode(), nickname, true)}>
              Create room
            </Button>
            <p className="text-center text-sm font-semibold text-muted">or join with a code</p>
          </>
        )}

        <Field
          label="Room code"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          maxLength={6}
          placeholder="ABCD"
          autoCapitalize="characters"
        />
        <Button
          type="submit"
          variant={room ? "primary" : "secondary"}
          disabled={!nickname || !ROOM_CODE_PATTERN.test(joinCode)}
        >
          Join room
        </Button>
      </form>
    </Card>
  );
}
