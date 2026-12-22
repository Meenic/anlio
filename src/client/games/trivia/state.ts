import { useState } from "react";
import type { QuestionMessage, RevealMessage } from "../../../shared/games/trivia";
import type { ClientMessage, ServerMessage } from "../../../shared/protocol";
import { playSound } from "../../sound";

// A question and when it ends on this page's performance.now() clock.
export type TimedQuestion = QuestionMessage & { endsAt: number };

export type TriviaState = {
  // The latest of each, or null before the first one arrives.
  question: TimedQuestion | null;
  reveal: RevealMessage | null;
  // This player's choice for the current question, or null.
  choice: number | null;
  answer: (choice: number) => void;
};

// Trivia's part of the room: its messages and this player's answer.
export function useTrivia(send: (msg: ClientMessage) => boolean) {
  const [question, setQuestion] = useState<TimedQuestion | null>(null);
  const [reveal, setReveal] = useState<RevealMessage | null>(null);
  const [answered, setAnswered] = useState<{ index: number; choice: number } | null>(null);

  const choice = question && answered?.index === question.index ? answered.choice : null;

  const state: TriviaState = {
    question,
    reveal,
    choice,
    answer(c) {
      if (!question || choice !== null) return;
      // False while offline: the buttons stay open.
      if (!send({ type: "answer", questionIndex: question.index, choice: c })) return;
      playSound("lockIn");
      setAnswered({ index: question.index, choice: c });
    },
  };

  return {
    state,
    receive(msg: ServerMessage) {
      if (msg.type === "question") {
        setQuestion({ ...msg, endsAt: performance.now() + msg.timeLeft });
      } else if (msg.type === "reveal") {
        setReveal(msg);
      }
    },
    // Back in the lobby, or disconnected.
    reset: () => setAnswered(null),
  };
}
