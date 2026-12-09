import { AVATAR_COLOURS, MAX_PLAYERS, NAME_MAX_LENGTH } from "../shared/protocol";

// A player's place in the room. Seats are kept in join order.
// `token` is the tab's secret and never leaves the server; `id` is public.
export type Seat = { id: string; token: string; name: string; colour: number };

export type SeatRequest = { token: string; resume?: string; name: string };

// Finds the seat for a join, in this order: the tab's own token, then an away
// seat named by `resume` (which moves to the new token), then a new seat.
// Null when a new seat is needed and the room is full.
// `changed` says whether the list needs saving.
export function takeSeat(
  seats: readonly Seat[],
  { token, resume, name }: SeatRequest,
  connected: ReadonlySet<string>,
  newId: () => string,
): { seats: Seat[]; seat: Seat; changed: boolean } | null {
  let index = seats.findIndex((s) => s.token === token);
  if (index === -1 && resume) {
    index = seats.findIndex((s) => s.token === resume && !connected.has(s.id));
  }
  if (index === -1) {
    if (seats.length >= MAX_PLAYERS) return null;
    const seatName = uniqueName(
      name,
      undefined,
      seats.map((s) => s.name),
    );
    const seat = { id: newId(), token, name: seatName, colour: freeColour(seats) };
    return { seats: [...seats, seat], seat, changed: true };
  }
  const old = seats[index];
  const others = seats.filter((_, i) => i !== index).map((s) => s.name);
  const seatName = uniqueName(name, old.name, others);
  if (old.token === token && old.name === seatName) {
    return { seats: [...seats], seat: old, changed: false };
  }
  const seat = { ...old, token, name: seatName };
  return { seats: seats.map((s, i) => (i === index ? seat : s)), seat, changed: true };
}

// The name a seat gets for `requested`, given the other seats' names, which it
// may not repeat (ignoring case). A taken name gets the lowest free number from 2.
// `current`, the seat's stored name, stays if it is `requested` or a number of it.
export function uniqueName(
  requested: string,
  current: string | undefined,
  others: readonly string[],
): string {
  const taken = new Set(others.map((n) => n.toLowerCase()));
  const free = (n: string) => !taken.has(n.toLowerCase());
  if (current !== undefined && free(current) && isNumberOf(current, requested)) return current;
  if (free(requested)) return requested;
  for (let n = 2; ; n++) {
    const candidate = numbered(requested, n);
    if (free(candidate)) return candidate;
  }
}

function isNumberOf(name: string, base: string): boolean {
  if (name === base) return true;
  const n = Number(/ (\d+)$/.exec(name)?.[1]);
  return n >= 2 && numbered(base, n) === name;
}

// "Ana 2", with the base cut so the whole fits NAME_MAX_LENGTH.
function numbered(base: string, n: number): string {
  const suffix = ` ${n}`;
  return base.slice(0, NAME_MAX_LENGTH - suffix.length).trimEnd() + suffix;
}

// The avatar colour the fewest seats have, lowest first.
export function freeColour(seats: readonly Seat[]): number {
  const counts = Array.from({ length: AVATAR_COLOURS }, () => 0);
  for (const s of seats) counts[s.colour]++;
  return counts.indexOf(Math.min(...counts));
}

// The earliest-joined seat that is connected.
export function hostId(seats: readonly Seat[], connected: ReadonlySet<string>): string | undefined {
  return seats.find((s) => connected.has(s.id))?.id;
}

// The seats that are connected, in join order.
export function dropAway(seats: readonly Seat[], connected: ReadonlySet<string>): Seat[] {
  return seats.filter((s) => connected.has(s.id));
}
