import type { ReactNode } from "react";
import { QUESTION_COUNT } from "../../../shared/protocol";
import { AnswerTile } from "../../ui/AnswerTile";
import { Button, type ButtonVariant } from "../../ui/Button";
import { Card } from "../../ui/Card";
import type { TimedQuestion } from "../../useRoom";
import { TimerBar } from "./TimerBar";

// Sun, pop, mint, sky, in option order.
const ANSWER_VARIANTS: ButtonVariant[] = ["primary", "pop", "mint", "sky"];

type Props = {
  question: TimedQuestion;
  // This player's choice, or null before answering.
  choice: number | null;
  watching: boolean;
  onAnswer: (choice: number) => void;
  strip: ReactNode;
  sidebar: ReactNode;
};

export function Question({ question, choice, watching, onAnswer, strip, sidebar }: Props) {
  return (
    <Card
      title={`Question ${question.index + 1} of ${QUESTION_COUNT}`}
      strip={strip}
      sidebar={sidebar}
    >
      <TimerBar endsAt={question.endsAt} />
      <h2 className="mt-5 text-xl font-bold">{question.text}</h2>

      <div className="mt-5 grid gap-3">
        {question.options.map((option, i) =>
          watching ? (
            <AnswerTile key={i} index={i}>
              {option}
            </AnswerTile>
          ) : (
            <Button
              key={i}
              variant={ANSWER_VARIANTS[i]}
              pressed={choice === i}
              disabled={choice !== null}
              onClick={() => onAnswer(i)}
            >
              {option}
            </Button>
          ),
        )}
      </div>

      {choice !== null && (
        <p className="mt-5 text-center font-semibold text-muted">
          Locked in. Waiting for the others…
        </p>
      )}
      {watching && (
        <p className="mt-5 text-center font-semibold text-muted">
          You joined mid-game, so you're watching. You'll play from the next one.
        </p>
      )}
    </Card>
  );
}
