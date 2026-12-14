import type { HandTable } from "../../../shared/games/blackjack";
import type { Phase, Player } from "../../../shared/protocol";
import type { Messages } from "../../i18n/en";
import type { GameScreen } from "../screen";
import { Betting } from "./Betting";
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
  const { table } = blackjack;
  if (!table || (phase !== "betting" && phase !== "play" && phase !== "dealer")) return null;
  return {
    screen: `${table.phase}-${table.round}`,
    title: t.blackjack.title(table.round + 1, table.total),
    body:
      table.phase === "betting" ? (
        <Betting
          table={table}
          players={players}
          selfId={selfId}
          watching={watching}
          waiting={blackjack.waiting}
          bet={blackjack.bet}
        />
      ) : (
        <Table
          table={table}
          blackjack={blackjack}
          players={players}
          selfId={selfId}
          watching={watching}
        />
      ),
    points: table.phase === "dealer" ? changes(table) : undefined,
  } satisfies GameScreen;
}

function changes(table: HandTable): Record<string, number> {
  return Object.fromEntries(Object.entries(table.results ?? {}).map(([id, r]) => [id, r.change]));
}
