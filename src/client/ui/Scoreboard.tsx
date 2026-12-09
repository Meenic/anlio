import type { Player, PlayerScore } from "../../shared/protocol";

type Props = {
  // Highest first, as the server sends them.
  scores: PlayerScore[];
  // Who has a seat now; anyone away or gone is marked as away.
  players: Player[];
  selfId: string;
  // Points from the last question, shown when above 0.
  points?: Record<string, number>;
};

export function Scoreboard({ scores, players, selfId, points }: Props) {
  const present = new Set(players.filter((p) => !p.away).map((p) => p.id));
  return (
    <ol className="grid grid-cols-1 gap-1">
      {scores.map((p) => {
        const gained = points?.[p.id] ?? 0;
        return (
          <li
            key={p.id}
            className={`flex items-center gap-3 rounded-2xl px-3 py-2 ${p.id === selfId ? "bg-mist" : ""}`}
          >
            {/* Equal scores share a rank. */}
            <span className="w-6 shrink-0 text-center font-bold text-muted">
              {scores.findIndex((s) => s.score === p.score) + 1}
            </span>
            <span className="min-w-0 flex-1 truncate font-medium">
              {p.name}
              {p.id === selfId && <span className="text-muted"> (you)</span>}
              {!present.has(p.id) && <span className="text-muted"> (away)</span>}
            </span>
            {gained > 0 && (
              <span className="text-sm font-semibold text-muted motion-safe:animate-pop">
                +{gained}
              </span>
            )}
            <span
              className={`font-bold tabular-nums ${gained > 0 ? "motion-safe:animate-pop" : ""}`}
            >
              {p.score}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
