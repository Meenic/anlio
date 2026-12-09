import type { Player } from "../../shared/protocol";
import { Avatar } from "./Avatar";

type Props = { players: Player[]; selfId: string };

// Players in the game, in join order.
export function PlayerStrip({ players, selfId }: Props) {
  return (
    <ul aria-label="Players" className="flex flex-wrap justify-center gap-2">
      {players
        .filter((p) => !p.watching)
        .map((p) => (
          <li key={p.id}>
            <Avatar
              name={p.name}
              colour={p.colour}
              small
              hollow={p.away}
              self={p.id === selfId}
              answered={p.answered}
            />
            <span className="sr-only">
              {p.name}
              {p.id === selfId && " (you)"}
              {p.away && ", away"}
              {p.answered && ", answered"}
            </span>
          </li>
        ))}
    </ul>
  );
}
