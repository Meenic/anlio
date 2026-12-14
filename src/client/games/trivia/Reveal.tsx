import type { RevealMessage } from "../../../shared/games/trivia";
import type { Player } from "../../../shared/protocol";
import { questionText, useLang } from "../../i18n/lang";
import { pickersByOption, revealResult } from "./result";
import { AnswerTile } from "../../ui/AnswerTile";
import { CheckIcon, ClockIcon, CrossIcon } from "../../ui/icons";
import { Scoreboard } from "../../ui/Scoreboard";
import type { TimedQuestion } from "./state";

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
  const result = revealResult(reveal, selfId);
  const { lang, t } = useLang();
  const { text, options } = questionText(question, lang);
  const pickers = pickersByOption(reveal, players, options.length);

  let banner = { look: "bg-night", icon: <ClockIcon />, text: t.reveal.timeUp };
  if (result === "right") {
    banner = { look: "bg-mint-edge", icon: <CheckIcon />, text: t.reveal.correct(points) };
  } else if (result === "wrong") {
    banner = { look: "bg-danger", icon: <CrossIcon />, text: t.reveal.wrong(options[choice!]) };
  }

  return (
    <>
      <p className="font-semibold text-muted">{text}</p>

      {!watching && (
        <div
          className={`${banner.look} mt-3 flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-xl font-bold text-white motion-safe:animate-pop`}
        >
          {banner.icon}
          <span className="min-w-0 text-center">{banner.text}</span>
        </div>
      )}

      <div className="mt-3 grid gap-2">
        {options.map((option, i) => {
          if (i === reveal.correct) {
            return (
              <AnswerTile key={i} index={i} mark="right" compact pickers={pickers[i]}>
                {option}
              </AnswerTile>
            );
          }
          return (
            <AnswerTile
              key={i}
              index={i}
              plain
              compact
              mark={i === choice ? "wrong" : undefined}
              pickers={pickers[i]}
            >
              {option}
            </AnswerTile>
          );
        })}
      </div>

      {/* In the sidebar from md. */}
      <div className="md:hidden">
        <h2 className="mt-6 mb-2 text-lg font-bold">{t.reveal.scores}</h2>
        <Scoreboard
          scores={reveal.scores}
          players={players}
          selfId={selfId}
          points={reveal.pointsByPlayer}
        />
      </div>
    </>
  );
}
