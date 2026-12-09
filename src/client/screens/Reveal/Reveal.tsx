import type { ReactNode } from "react";
import type { Player, RevealMessage } from "../../../shared/protocol";
import { revealResult } from "../../result";
import { AnswerTile } from "../../ui/AnswerTile";
import { Card } from "../../ui/Card";
import { CheckIcon, ClockIcon, CrossIcon } from "../../ui/icons";
import { Scoreboard } from "../../ui/Scoreboard";
import type { TimedQuestion } from "../../useRoom";

type Props = {
  question: TimedQuestion;
  reveal: RevealMessage;
  players: Player[];
  selfId: string;
  watching: boolean;
  strip: ReactNode;
  sidebar: ReactNode;
};

export function Reveal({ question, reveal, players, selfId, watching, strip, sidebar }: Props) {
  const choice = reveal.answersByPlayer[selfId];
  const points = reveal.pointsByPlayer[selfId] ?? 0;
  const result = revealResult(reveal, selfId);

  let banner = { look: "bg-night", icon: <ClockIcon />, text: "Time's up. +0" };
  if (result === "right") {
    banner = { look: "bg-mint-edge", icon: <CheckIcon />, text: `Correct! +${points}` };
  } else if (result === "wrong") {
    banner = {
      look: "bg-danger",
      icon: <CrossIcon />,
      text: `You picked ${question.options[choice!]}. +0`,
    };
  }

  return (
    <Card
      title={`Question ${question.index + 1} of ${question.total}`}
      strip={strip}
      sidebar={sidebar}
    >
      <p className="font-semibold text-muted">{question.text}</p>

      {!watching && (
        <div
          className={`${banner.look} mt-3 flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-xl font-bold text-white motion-safe:animate-pop`}
        >
          {banner.icon}
          <span className="min-w-0 text-center">{banner.text}</span>
        </div>
      )}

      <div className="mt-3 grid gap-2">
        {question.options.map((option, i) => {
          if (i === reveal.correct) {
            return (
              <AnswerTile key={i} index={i} mark="right" compact>
                {option}
              </AnswerTile>
            );
          }
          return (
            <AnswerTile key={i} index={i} plain compact mark={i === choice ? "wrong" : undefined}>
              {option}
            </AnswerTile>
          );
        })}
      </div>

      {/* In the sidebar from md. */}
      <div className="md:hidden">
        <h2 className="mt-6 mb-2 text-lg font-bold">Scores</h2>
        <Scoreboard
          scores={reveal.scores}
          players={players}
          selfId={selfId}
          points={reveal.pointsByPlayer}
        />
      </div>
    </Card>
  );
}
