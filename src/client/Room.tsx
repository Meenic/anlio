import { type ReactNode, useEffect, useRef } from "react";
import { MAX_PLAYERS } from "../shared/protocol";
import { revealResult } from "./result";
import { Lobby } from "./screens/Lobby/Lobby";
import { Question } from "./screens/Question/Question";
import { Results } from "./screens/Results/Results";
import { Reveal } from "./screens/Reveal/Reveal";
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
  const { phase, players, question, reveal, results, selfId, messages } = state;
  const watching = players.find((p) => p.id === selfId)?.watching ?? false;
  const playing = phase === "question" || phase === "reveal";
  // Watchers don't chat: the strip and the results leave them out.
  const chat = watching ? undefined : state.chat;
  // Once per phase change, not per message.
  const lastPhase = useRef(phase);
  useEffect(() => {
    if (phase === lastPhase.current) return;
    lastPhase.current = phase;
    if (phase === "reveal" && reveal && !watching) playSound(revealResult(reveal, selfId));
    if (phase === "results") playSound("results");
  }, [phase, reveal, watching, selfId]);

  const sidebar = (
    <PlayerList
      players={players}
      selfId={selfId}
      scores={playing}
      points={phase === "reveal" ? reveal?.pointsByPlayer : undefined}
      messages={messages}
      chat={chat}
    />
  );
  const strip = <PlayerStrip players={players} selfId={selfId} messages={messages} chat={chat} />;

  if (!state.ready) return null;

  if (state.replaced) {
    return (
      <Card title="Playing in another tab">
        <p className="font-medium">
          This seat is open in another tab. Reload this page to play here.
        </p>
      </Card>
    );
  }

  if (state.full) {
    return (
      <Card title={`Room ${room} is full`}>
        <p className="font-medium">
          It holds {MAX_PLAYERS} players. Reload to try again when someone leaves, or{" "}
          <a href="/" className="underline">
            start a new room
          </a>
          .
        </p>
      </Card>
    );
  }

  // The server sends a phase's message before the state that enters it.
  let screen: "lobby" | "question" | "reveal" | "results";
  let title: string;
  let body: ReactNode;
  if (phase === "question" && question) {
    screen = "question";
    title = `Question ${question.index + 1} of ${question.total}`;
    body = (
      <Question
        question={question}
        choice={state.choice}
        watching={watching}
        onAnswer={state.answer}
      />
    );
  } else if (phase === "reveal" && question && reveal) {
    screen = "reveal";
    title = `Question ${question.index + 1} of ${question.total}`;
    body = (
      <Reveal
        question={question}
        reveal={reveal}
        players={players}
        selfId={selfId}
        watching={watching}
      />
    );
  } else if (phase === "results" && results) {
    screen = "results";
    title = "Results";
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
    title = `Room ${room}`;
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
  const inGame = screen === "question" || screen === "reveal";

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
