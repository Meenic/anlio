import { type SubmitEvent, useEffect, useRef, useState } from "react";
import { MAX_PLAYERS, NAME_MAX_LENGTH, ROOM_CODE_PATTERN } from "../../../shared/protocol";
import { useLang } from "../../i18n/lang";
import { savedName } from "../../storage";
import type { JoinFailure } from "../../useRoom";
import { Button } from "../../ui/Button";
import { Card } from "../../ui/Card";
import { Field } from "../../ui/Field";
import { StillConnecting } from "../../ui/StillConnecting";

export type EnterAction = "create" | "join";

// Why Home is back after a Create or Join.
export type HomeFailure = { room: string; reason: JoinFailure } | "createFailed";

type Props = {
  room: string | null; // set when the player opened a share link
  // This tab's nickname, if it has one.
  name: string | null;
  // The button waiting for the room's first state.
  pending: EnterAction | null;
  failure: HomeFailure | null;
  onJoin: (room: string, name: string) => void;
  onCreate: (name: string) => void;
  onCancel: () => void;
};

export function Home({ room, name: tabName, pending, failure, onJoin, onCreate, onCancel }: Props) {
  const [name, setName] = useState(() => tabName ?? savedName());
  const [code, setCode] = useState(room ?? "");
  const createButton = useRef<HTMLButtonElement>(null);
  const joinButton = useRef<HTMLButtonElement>(null);
  const lastPending = useRef(pending);
  const { t } = useLang();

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
    if (nickname && ROOM_CODE_PATTERN.test(joinCode)) onJoin(joinCode, nickname);
  }

  return (
    <Card title="Anlio" langButton>
      <form onSubmit={join} className="grid gap-4">
        <fieldset disabled={pending !== null} className="grid min-w-0 gap-4">
          <Field
            label={t.home.nickname}
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={NAME_MAX_LENGTH}
            placeholder={t.home.namePlaceholder}
            autoFocus
          />

          {!room && (
            <>
              <Button
                ref={createButton}
                disabled={!nickname}
                busy={pending === "create"}
                onClick={() => onCreate(nickname)}
              >
                {t.home.create}
              </Button>
              <p className="text-center text-sm font-semibold text-muted">{t.home.orJoin}</p>
            </>
          )}

          <Field
            label={t.home.roomCode}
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
            {t.home.join}
          </Button>
        </fieldset>

        {pending && <StillConnecting onCancel={onCancel} />}
        {failure === "createFailed" && <p className="text-danger">{t.home.createFailed}</p>}
        {failure && failure !== "createFailed" && (
          <p className="text-danger">
            {failure.reason.kind === "notFound" ? (
              <>
                {t.notFound.title(failure.room)}. {t.notFound.checkCode}{" "}
                <a href="/" className="underline">
                  {t.notFound.newRoom}
                </a>
                .
              </>
            ) : failure.reason.kind === "full" ? (
              <>
                {t.full.title(failure.room)}. {t.full.holds(MAX_PLAYERS)} {t.full.tryAgain}{" "}
                <a href="/" className="underline">
                  {t.full.newRoom}
                </a>
                .
              </>
            ) : (
              t.errors[failure.reason.code]
            )}
          </p>
        )}
      </form>
    </Card>
  );
}
