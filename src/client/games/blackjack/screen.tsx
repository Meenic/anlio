import type { Phase, Player } from "../../../shared/protocol";
import type { Messages } from "../../i18n/en";
import type { GameScreen } from "../screen";
import { Seat } from "./Friends";
import type { BlackjackState } from "./state";
import { Table } from "./Table";

type Props = {
  phase: Phase;
  blackjack: BlackjackState;
  players: Player[];
  selfId: string;
  watching: boolean;
  t: Messages;
};

// The card's contents for a blackjack phase, or null until its table has arrived.
export function blackjackScreen({ phase, blackjack, players, selfId, watching, t }: Props) {
  const { frame } = blackjack;
  if (
    !frame ||
    (phase !== "betting" && phase !== "dealing" && phase !== "play" && phase !== "dealer")
  )
    return null;
  const { table } = frame;
  return {
    screen: "blackjack",
    soundKey: `${table.phase}-${table.round}${table.phase === "dealer" && table.results ? "-paid" : ""}`,
    title: t.blackjack.title(table.round + 1, table.total),
    body: (
      <Table
        frame={frame}
        blackjack={blackjack}
        players={players}
        selfId={selfId}
        watching={watching}
      />
    ),
    playerDetails: (player) => <Seat frame={frame} player={player} />,
  } satisfies GameScreen;
}
