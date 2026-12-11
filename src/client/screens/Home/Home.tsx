import { type SubmitEvent, useEffect, useRef, useState } from "react";
import { MAX_PLAYERS, NAME_MAX_LENGTH, ROOM_CODE_PATTERN } from "../../../shared/protocol";
import { savedName } from "../../storage";
import type { JoinFailure } from "../../useRoom";
import { Button } from "../../ui/Button";
import { Card } from "../../ui/Card";
import { Field } from "../../ui/Field";
import { StillConnecting } from "../../ui/StillConnecting";

const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ"; // no I or O

function newRoomCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(4));
  return Array.from(bytes, (b) => LETTERS[b % LETTERS.length]).join("");
}

export type EnterAction = "create" | "join";

type Props = {
  room: string | null; // set when the player opened a share link
  // This tab's nickname, if it has one.
  name: string | null;
  // The button waiting for the room's first state.
  pending: EnterAction | null;
  failure: { room: string; reason: JoinFailure } | null;
  onEnter: (room: string, name: string, action: EnterAction) => void;
  onCancel: () => void;
};

export function Home({ room, name: tabName, pending, failure, onEnter, onCancel }: Props) {
  const [name, setName] = useState(() => tabName ?? savedName());
  const [code, setCode] = useState(room ?? "");
  const createButton = useRef<HTMLButtonElement>(null);
  const joinButton = useRef<HTMLButtonElement>(null);
  const lastPending = useRef(pending);

  // A failed or cancelled wait gives focus back to the button that started it.
  useEffect(() => {
    const was = lastPending.current;
    lastPending.current = pending;
    if (was && !pending) (was === "create" ? createButton : joinButton).current?.focus();
  }, [pending]);

  const nickname = name.trim();
  const joinCode = code.trim().toUpperCase();

  function join(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (nickname && ROOM_CODE_PATTERN.test(joinCode)) onEnter(joinCode, nickname, "join");
  }

  return (
    <Card title="Anlio">
      <form onSubmit={join} className="grid gap-4">
        <fieldset disabled={pending !== null} className="grid min-w-0 gap-4">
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
              <Button
                ref={createButton}
                disabled={!nickname}
                busy={pending === "create"}
                onClick={() => onEnter(newRoomCode(), nickname, "create")}
              >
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
            ref={joinButton}
            type="submit"
            variant={room ? "primary" : "secondary"}
            disabled={!nickname || !ROOM_CODE_PATTERN.test(joinCode)}
            busy={pending === "join"}
          >
            Join room
          </Button>
        </fieldset>

        {pending && <StillConnecting onCancel={onCancel} />}
        {failure && (
          <p className="text-danger">
            {failure.reason.kind === "full" ? (
              <>
                Room {failure.room} is full. It holds {MAX_PLAYERS} players. Try again when someone
                leaves, or{" "}
                <a href="/" className="underline">
                  start a new room
                </a>
                .
              </>
            ) : (
              failure.reason.message
            )}
          </p>
        )}
      </form>
    </Card>
  );
}
