import type { Player, ResultsMessage } from "../../../shared/protocol";
import { Button } from "../../ui/Button";
import { Card } from "../../ui/Card";
import { Scoreboard } from "../../ui/Scoreboard";

type Props = {
  results: ResultsMessage;
  players: Player[];
  selfId: string;
  onPlayAgain: () => void;
};

export function Results({ results, players, selfId, onPlayAgain }: Props) {
  const host = players.find((p) => p.isHost);
  return (
    <Card title="Results">
      <Scoreboard scores={results.finalScores} players={players} selfId={selfId} />
      <div className="mt-6 grid">
        {host?.id === selfId ? (
          <Button onClick={onPlayAgain}>Play again</Button>
        ) : (
          host && (
            <p className="text-center font-semibold text-muted">
              Waiting for {host.name} to play again
            </p>
          )
        )}
      </div>
    </Card>
  );
}
