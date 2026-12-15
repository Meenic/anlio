import type { Phase, Player } from "../../../shared/protocol";
import type { Messages } from "../../i18n/en";
import type { Sound } from "../../sound";
import type { GameScreen } from "../screen";
import { Question } from "./Question";
import { revealResult } from "./result";
import { Reveal } from "./Reveal";
import type { TriviaState } from "./state";

type Props = {
  phase: Phase;
  trivia: TriviaState;
  players: Player[];
  selfId: string;
  watching: boolean;
  t: Messages;
};

// The card's contents for a trivia phase, or null until its message has arrived.
// The server sends a phase's message before the state that enters it.
export function triviaScreen({ phase, trivia, players, selfId, watching, t }: Props) {
  const { question, reveal } = trivia;
  if (!question) return null;
  const title = t.question.title(question.index + 1, question.total);
  if (phase === "question") {
    const locked = trivia.choice !== null || !!players.find((p) => p.id === selfId)?.answered;
    return {
      screen: "question",
      title,
      body: (
        <Question
          question={question}
          choice={trivia.choice}
          locked={locked}
          watching={watching}
          othersLeft={players.some((p) => p.id !== selfId && !p.watching && !p.away && !p.answered)}
          onAnswer={trivia.answer}
        />
      ),
    } satisfies GameScreen;
  }
  if (phase === "reveal" && reveal) {
    return {
      screen: "reveal",
      title,
      body: (
        <Reveal
          question={question}
          reveal={reveal}
          players={players}
          selfId={selfId}
          watching={watching}
        />
      ),
      points: reveal.pointsByPlayer,
    } satisfies GameScreen;
  }
  return null;
}

// The sound for entering a trivia phase.
export function triviaSound(phase: Phase, trivia: TriviaState, selfId: string): Sound | null {
  return phase === "reveal" && trivia.reveal ? revealResult(trivia.reveal, selfId) : null;
}
