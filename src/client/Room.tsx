import { Lobby } from "./screens/Lobby/Lobby";
import { Question } from "./screens/Question/Question";
import { Results } from "./screens/Results/Results";
import { Reveal } from "./screens/Reveal/Reveal";
import { useRoom } from "./useRoom";

type Props = { room: string; name: string };

// Connects to the room and shows the screen for its current phase.
export function Room({ room, name }: Props) {
  const state = useRoom(room, name);
  const { phase, players, question, reveal, results, selfId } = state;
  const watching = players.find((p) => p.id === selfId)?.watching ?? false;

  // The server sends a phase's message before the state that enters it.
  if (phase === "question" && question) {
    return (
      <Question
        question={question}
        choice={state.choice}
        watching={watching}
        onAnswer={state.answer}
      />
    );
  }
  if (phase === "reveal" && question && reveal) {
    return (
      <Reveal
        question={question}
        reveal={reveal}
        players={players}
        selfId={selfId}
        watching={watching}
      />
    );
  }
  if (phase === "results" && results) {
    return (
      <Results results={results} players={players} selfId={selfId} onPlayAgain={state.playAgain} />
    );
  }
  return (
    <Lobby
      room={room}
      connected={state.connected}
      players={players}
      error={state.error}
      selfId={selfId}
      onStart={state.start}
    />
  );
}
