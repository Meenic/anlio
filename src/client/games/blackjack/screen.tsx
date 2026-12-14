import type { TableMessage } from "../../../shared/games/blackjack";
import type { Phase, Player } from "../../../shared/protocol";
import type { Messages } from "../../i18n/en";
import type { GameScreen } from "../screen";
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
  if (!table || (phase !== "play" && phase !== "dealer")) return null;
  return {
    screen: `${table.results ? "dealer" : "play"}-${table.round}`,
    title: t.blackjack.title(table.round + 1, table.total),
    body: <Table blackjack={blackjack} players={players} selfId={selfId} watching={watching} />,
    points: table.results && changes(table),
  } satisfies GameScreen;
}

function changes(table: TableMessage): Record<string, number> {
  return Object.fromEntries(Object.entries(table.results ?? {}).map(([id, r]) => [id, r.change]));
}
