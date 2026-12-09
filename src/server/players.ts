// A player's place in the room. Seats are kept in join order.
// `token` is the tab's secret and never leaves the server; `id` is public.
export type Seat = { id: string; token: string; name: string };

export type SeatRequest = { token: string; resume?: string; name: string };

// Finds the seat for a join, in this order: the tab's own token, then an away
// seat named by `resume` (which moves to the new token), then a new seat.
// `changed` says whether the list needs saving.
export function takeSeat(
  seats: readonly Seat[],
  { token, resume, name }: SeatRequest,
  connected: ReadonlySet<string>,
  newId: () => string,
): { seats: Seat[]; seat: Seat; changed: boolean } {
  let index = seats.findIndex((s) => s.token === token);
  if (index === -1 && resume) {
    index = seats.findIndex((s) => s.token === resume && !connected.has(s.id));
  }
  if (index === -1) {
    const seat = { id: newId(), token, name };
    return { seats: [...seats, seat], seat, changed: true };
  }
  const old = seats[index];
  if (old.token === token && old.name === name) {
    return { seats: [...seats], seat: old, changed: false };
  }
  const seat = { ...old, token, name };
  return { seats: seats.map((s, i) => (i === index ? seat : s)), seat, changed: true };
}

// The earliest-joined seat that is connected.
export function hostId(seats: readonly Seat[], connected: ReadonlySet<string>): string | undefined {
  return seats.find((s) => connected.has(s.id))?.id;
}

// The seats that are connected, in join order.
export function dropAway(seats: readonly Seat[], connected: ReadonlySet<string>): Seat[] {
  return seats.filter((s) => connected.has(s.id));
}
