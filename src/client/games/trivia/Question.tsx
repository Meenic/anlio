import { questionText, useLang } from "../../i18n/lang";
import { AnswerTile } from "../../ui/AnswerTile";
import { Button, type ButtonVariant } from "../../ui/Button";
import type { TimedQuestion } from "./state";
import { TimerBar } from "../../ui/TimerBar";

// Sun, pop, mint, sky, in option order.
const ANSWER_VARIANTS: ButtonVariant[] = ["primary", "pop", "mint", "sky"];

type Props = {
  question: TimedQuestion;
  // This player's choice, or null before answering.
  choice: number | null;
  // This player has answered the current question.
  locked: boolean;
  watching: boolean;
  // Another connected player still has to answer.
  othersLeft: boolean;
  onAnswer: (choice: number) => void;
};

export function Question({ question, choice, locked, watching, othersLeft, onAnswer }: Props) {
  const { lang, t } = useLang();
  const { text, options } = questionText(question, lang);
  return (
    <>
      <TimerBar endsAt={question.endsAt} timeLimit={question.timeLimit} />
      <div className="mt-5">
        {question.hard && (
          <p className="mb-2">
            <span className="rounded-full bg-pop-edge px-3 py-0.5 text-sm font-bold text-white">
              <span aria-hidden="true">×2</span>
              <span className="sr-only">{t.question.double}</span>
            </span>
          </p>
        )}
        <h2 className="text-xl font-bold">{text}</h2>
      </div>

      <div className="mt-5 grid gap-3">
        {options.map((option, i) =>
          watching ? (
            <AnswerTile key={i} index={i}>
              {option}
            </AnswerTile>
          ) : (
            <Button
              key={i}
              variant={ANSWER_VARIANTS[i]}
              pressed={choice === i}
              disabled={locked}
              onClick={() => onAnswer(i)}
            >
              {option}
            </Button>
          ),
        )}
      </div>

      {locked && othersLeft && (
        <p className="mt-5 text-center font-semibold text-muted">{t.question.lockedIn}</p>
      )}
      {watching && (
        <p className="mt-5 text-center font-semibold text-muted">{t.question.watching}</p>
      )}
    </>
  );
}
