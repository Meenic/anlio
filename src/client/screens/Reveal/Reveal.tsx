import { type Player, QUESTION_COUNT, type RevealMessage } from "../../../shared/protocol";
import { AnswerTile } from "../../ui/AnswerTile";
import { Card } from "../../ui/Card";
import { Scoreboard } from "../../ui/Scoreboard";
import type { TimedQuestion } from "../../useRoom";

type Props = {
  question: TimedQuestion;
  reveal: RevealMessage;
  players: Player[];
  selfId: string;
  watching: boolean;
};

export function Reveal({ question, reveal, players, selfId, watching }: Props) {
  const choice = reveal.answersByPlayer[selfId];
  const points = reveal.pointsByPlayer[selfId] ?? 0;

  let result = "Time's up. +0";
  if (choice === reveal.correct) result = `Correct! +${points}`;
  else if (choice !== undefined) result = `You picked ${question.options[choice]}. +0`;

  return (
    <Card title={`Question ${question.index + 1} of ${QUESTION_COUNT}`}>
      <p className="font-semibold text-muted">{question.text}</p>
      <div className="mt-3">
        <AnswerTile index={reveal.correct}>{question.options[reveal.correct]}</AnswerTile>
      </div>
      {!watching && <p className="mt-5 text-center text-xl font-bold">{result}</p>}

      <h2 className="mt-6 mb-2 text-lg font-bold">Scores</h2>
      <Scoreboard
        scores={reveal.scores}
        players={players}
        selfId={selfId}
        points={reveal.pointsByPlayer}
      />
    </Card>
  );
}
