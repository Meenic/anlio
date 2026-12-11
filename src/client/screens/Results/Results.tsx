import type { Player, ResultsMessage } from "../../../shared/protocol";
import type { Chat, ChatBubble } from "../../useRoom";
import { useLang } from "../../i18n/lang";
import { Button } from "../../ui/Button";
import { Scoreboard } from "../../ui/Scoreboard";

type Props = {
  results: ResultsMessage;
  players: Player[];
  selfId: string;
  messages: Record<string, ChatBubble>;
  chat: Chat | undefined;
  onPlayAgain: () => void;
};

export function Results({ results, players, selfId, messages, chat, onPlayAgain }: Props) {
  const host = players.find((p) => p.isHost);
  const { t } = useLang();
  return (
    <>
      <Scoreboard
        scores={results.finalScores}
        players={players}
        selfId={selfId}
        messages={messages}
        chat={chat}
      />
      <div className="mt-6 grid">
        {host?.id === selfId ? (
          <Button onClick={onPlayAgain}>{t.results.playAgain}</Button>
        ) : (
          host && (
            <p className="text-center font-semibold text-muted">
              {t.results.waitingToPlayAgain(host.name)}
            </p>
          )
        )}
      </div>
    </>
  );
}
