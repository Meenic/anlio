import { type ReactNode, useEffect, useRef } from "react";
import { MAX_PLAYERS } from "../shared/protocol";
import type { GameScreen } from "./games/screen";
import { triviaScreen, triviaSound } from "./games/trivia/screen";
import { useLang } from "./i18n/lang";
import { Lobby } from "./screens/Lobby/Lobby";
import { Results } from "./screens/Results/Results";
import { playSound } from "./sound";
import { Card } from "./ui/Card";
import { PlayerList } from "./ui/PlayerList";
import { PlayerStrip } from "./ui/PlayerStrip";
import { type JoinFailure, useRoom } from "./useRoom";

type Props = {
  room: string;
  name: string;
  onReady: () => void;
  onFail: (reason: JoinFailure) => void;
};

// Connects to the room and shows the screen for its current phase, from its first state.
export function Room({ room, name, onReady, onFail }: Props) {
  const state = useRoom(room, name, { onReady, onFail });
  const { t } = useLang();
  const { phase, players, trivia, results, selfId, messages } = state;
  const watching = players.find((p) => p.id === selfId)?.watching ?? false;
  const playing = phase !== "lobby" && phase !== "results";
  // Watchers don't chat: the strip and the results leave them out.
  const chat = watching ? undefined : state.chat;
  // Once per phase change, not per message.
  const lastPhase = useRef(phase);
  useEffect(() => {
    if (phase === lastPhase.current) return;
    lastPhase.current = phase;
    const sound = phase === "results" ? "results" : triviaSound(phase, trivia, selfId);
    if (sound && (!watching || sound === "results")) playSound(sound);
  }, [phase, trivia, watching, selfId]);

  const gameScreen: GameScreen | null =
    playing && state.game === "trivia"
      ? triviaScreen({ phase, trivia, players, selfId, watching, t })
      : null;

  const sidebar = (
    <PlayerList
      players={players}
      selfId={selfId}
      scores={playing}
      points={gameScreen?.points}
      messages={messages}
      chat={chat}
    />
  );
  const strip = <PlayerStrip players={players} selfId={selfId} messages={messages} chat={chat} />;

  if (!state.ready) return null;

  if (state.replaced) {
    return (
      <Card title={t.replaced.title}>
        <p className="font-medium">{t.replaced.body}</p>
      </Card>
    );
  }

  if (state.full) {
    return (
      <Card title={t.full.title(room)}>
        <p className="font-medium">
          {t.full.holds(MAX_PLAYERS)} {t.full.reloadToTryAgain}{" "}
          <a href="/" className="underline">
            {t.full.newRoom}
          </a>
          .
        </p>
      </Card>
    );
  }

  if (state.notFound) {
    return (
      <Card title={t.notFound.title(room)}>
        <p className="font-medium">
          {t.notFound.closed}{" "}
          <a href="/" className="underline">
            {t.notFound.newRoom}
          </a>
          .
        </p>
      </Card>
    );
  }

  let screen: string;
  let title: string;
  let body: ReactNode;
  if (gameScreen) {
    ({ screen, title, body } = gameScreen);
  } else if (phase === "results" && results) {
    screen = "results";
    title = t.results.title;
    body = (
      <Results
        results={results}
        players={players}
        selfId={selfId}
        messages={messages}
        chat={chat}
        onPlayAgain={state.playAgain}
      />
    );
  } else {
    screen = "lobby";
    title = t.roomTitle(room);
    body = (
      <Lobby
        room={room}
        connected={state.connected}
        players={players}
        settings={state.settings}
        error={state.error}
        selfId={selfId}
        messages={messages}
        chat={chat}
        onSettings={state.changeSettings}
        onStart={state.start}
      />
    );
  }
  const inGame = !!gameScreen;

  return (
    <Card
      title={title}
      screen={screen}
      strip={inGame ? strip : undefined}
      sidebar={screen === "results" ? undefined : sidebar}
    >
      {body}
    </Card>
  );
}
