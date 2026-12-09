import type { Player } from "../../shared/protocol";
import { Avatar } from "./Avatar";
import { CheckIcon } from "./icons";

type Props = {
  players: Player[];
  selfId: string;
  // Scores and ✓ marks; off in the lobby.
  scores?: boolean;
  points?: Record<string, number>;
};

// Highest score first, ties in join order, watchers last.
export function PlayerList({ players, selfId, scores, points }: Props) {
  const sorted = [...players].sort(
    (a, b) => Number(a.watching) - Number(b.watching) || b.score - a.score,
  );
  return (
    <>
      <h2 className="mb-3 text-lg font-bold">Players ({players.length})</h2>
      <ul className="grid grid-cols-1 gap-1">
        {sorted.map((p) => {
          const status = [
            p.id === selfId && "you",
            p.away && "away",
            p.watching && "watching",
          ].filter(Boolean);
          const gained = points?.[p.id] ?? 0;
          // Rows fade in only in the lobby: game screens remount the list every phase.
          return (
            <li
              key={p.id}
              className={`flex items-center gap-3 rounded-2xl px-2 py-1.5 ${p.id === selfId ? "bg-mist" : ""} ${scores ? "" : "motion-safe:animate-enter"}`}
            >
              <Avatar name={p.name} colour={p.colour} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="truncate font-medium">{p.name}</span>
                  {p.isHost && (
                    <span className="shrink-0 rounded-full bg-sun px-2 text-xs font-bold">
                      host
                    </span>
                  )}
                </div>
                {status.length > 0 && (
                  <div className="text-sm text-muted">{status.join(" · ")}</div>
                )}
              </div>
              {scores && p.answered && (
                <span className="flex text-mint-edge motion-safe:animate-grow">
                  <CheckIcon />
                  <span className="sr-only">answered</span>
                </span>
              )}
              {scores && gained > 0 && (
                <span className="text-sm font-semibold text-muted motion-safe:animate-pop">
                  +{gained}
                </span>
              )}
              {scores && !p.watching && (
                <span
                  className={`font-bold tabular-nums ${gained > 0 ? "motion-safe:animate-pop" : ""}`}
                >
                  {p.score}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
