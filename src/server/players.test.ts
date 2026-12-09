import { describe, expect, it } from "vitest";
import { AVATAR_COLOURS, MAX_PLAYERS } from "../shared/protocol";
import { dropAway, freeColour, hostId, type Seat, takeSeat, uniqueName } from "./players";

const A = "a".repeat(32);
const B = "b".repeat(32);
const C = "c".repeat(32);

const ana: Seat = { id: "p1", token: A, name: "Ana", colour: 0 };
const bo: Seat = { id: "p2", token: B, name: "Bo", colour: 1 };

const newId = () => "new";
const none = new Set<string>();

// takeSeat for cases where the room has room.
function take(...args: Parameters<typeof takeSeat>) {
  const result = takeSeat(...args);
  if (!result) throw new Error("room full");
  return result;
}

// A full room: Ana, Bo, then seats p3… with their own tokens.
const fullRoom: Seat[] = [
  ana,
  bo,
  ...Array.from({ length: MAX_PLAYERS - 2 }, (_, i) => ({
    id: `p${i + 3}`,
    token: (i + 1).toString(16).padStart(32, "0"),
    name: `P${i + 3}`,
    colour: (i + 2) % AVATAR_COLOURS,
  })),
];

describe("takeSeat", () => {
  it("gives a new token a new seat at the end", () => {
    const result = take([ana], { token: B, name: "Bo" }, none, newId);
    expect(result.seat).toEqual({ id: "new", token: B, name: "Bo", colour: 1 });
    expect(result.seats).toEqual([ana, result.seat]);
    expect(result.changed).toBe(true);
  });

  it("gives a known token its own seat back, unchanged", () => {
    const result = take([ana, bo], { token: A, name: "Ana" }, none, newId);
    expect(result.seat).toBe(ana);
    expect(result.seats).toEqual([ana, bo]);
    expect(result.changed).toBe(false);
  });

  it("keeps the seat when the same token comes back connected", () => {
    const result = take([ana], { token: A, name: "Ana" }, new Set(["p1"]), newId);
    expect(result.seat).toBe(ana);
  });

  it("renames a seat in place", () => {
    const result = take([ana, bo], { token: A, name: "Anna" }, none, newId);
    expect(result.seat).toEqual({ id: "p1", token: A, name: "Anna", colour: 0 });
    expect(result.seats[0]).toBe(result.seat);
    expect(result.changed).toBe(true);
  });

  it("moves an away seat to the new token when resumed", () => {
    const result = take([ana, bo], { token: C, resume: A, name: "Ana" }, none, newId);
    expect(result.seat).toEqual({ id: "p1", token: C, name: "Ana", colour: 0 });
    expect(result.seats).toEqual([result.seat, bo]);
    expect(result.changed).toBe(true);
  });

  it("doesn't resume a seat that is connected", () => {
    const result = take([ana], { token: C, resume: A, name: "Ana" }, new Set(["p1"]), newId);
    expect(result.seat.id).toBe("new");
    expect(result.seats).toHaveLength(2);
  });

  it("prefers the tab's own token over resume", () => {
    const result = take([ana, bo], { token: B, resume: A, name: "Bo" }, none, newId);
    expect(result.seat).toBe(bo);
  });

  it("gives an unknown resume token a new seat", () => {
    const result = take([ana], { token: C, resume: B, name: "Cy" }, none, newId);
    expect(result.seat.id).toBe("new");
  });

  it("doesn't change the list it was given", () => {
    const seats = [ana];
    takeSeat(seats, { token: A, name: "Anna" }, none, newId);
    takeSeat(seats, { token: B, name: "Bo" }, none, newId);
    expect(seats).toEqual([ana]);
  });

  it("refuses a new seat in a full room, away seats included", () => {
    expect(takeSeat(fullRoom, { token: C, name: "Cy" }, none, newId)).toBeNull();
    expect(takeSeat(fullRoom.slice(1), { token: C, name: "Cy" }, none, newId)).not.toBeNull();
  });

  it("lets a token back into its own seat in a full room", () => {
    const result = take(fullRoom, { token: A, name: "Ana" }, none, newId);
    expect(result.seat).toBe(ana);
    expect(result.changed).toBe(false);
  });

  it("lets resume take an away seat in a full room", () => {
    const result = take(fullRoom, { token: C, resume: A, name: "Ana" }, new Set(["p2"]), newId);
    expect(result.seat).toEqual({ id: "p1", token: C, name: "Ana", colour: 0 });
    expect(result.seats).toHaveLength(MAX_PLAYERS);
  });

  it("refuses resume of a connected seat in a full room", () => {
    expect(
      takeSeat(fullRoom, { token: C, resume: A, name: "Ana" }, new Set(["p1"]), newId),
    ).toBeNull();
  });

  it("numbers a new seat whose name is taken", () => {
    const result = take([ana], { token: C, name: "ana" }, none, newId);
    expect(result.seat.name).toBe("ana 2");
  });

  it("keeps a numbered name when the seat comes back", () => {
    const ana2: Seat = { id: "p3", token: C, name: "Ana 2", colour: 2 };
    const result = take([ana, bo, ana2], { token: C, name: "Ana" }, none, newId);
    expect(result.seat).toBe(ana2);
    expect(result.changed).toBe(false);
  });

  it("numbers a rename that clashes", () => {
    const result = take([ana, bo], { token: B, name: "Ana" }, none, newId);
    expect(result.seat).toEqual({ id: "p2", token: B, name: "Ana 2", colour: 1 });
    expect(result.changed).toBe(true);
  });
});

describe("uniqueName", () => {
  it("keeps a free name", () => {
    expect(uniqueName("Ana", undefined, ["Bo"])).toBe("Ana");
  });

  it("numbers a taken name, ignoring case", () => {
    expect(uniqueName("Ana", undefined, ["ANA"])).toBe("Ana 2");
  });

  it("takes the lowest free number", () => {
    expect(uniqueName("Ana", undefined, ["Ana", "Ana 3"])).toBe("Ana 2");
    expect(uniqueName("Ana", undefined, ["Ana", "ana 2", "Ana 3"])).toBe("Ana 4");
  });

  it("keeps the seat's number after the first Ana leaves", () => {
    expect(uniqueName("Ana", "Ana 2", ["Bo"])).toBe("Ana 2");
  });

  it("drops the number when the name changes", () => {
    expect(uniqueName("Anna", "Ana 2", ["Ana"])).toBe("Anna");
  });

  it("doesn't keep a stored name that now clashes", () => {
    expect(uniqueName("Ana", "Ana 2", ["Ana", "ana 2"])).toBe("Ana 3");
  });

  it("doesn't count a name the player typed as a number of another", () => {
    expect(uniqueName("Ana", "Ana 02", ["Ana"])).toBe("Ana 2");
  });

  it("cuts a long name so the number fits 20 characters", () => {
    const long = "Alexandria Ocasio-Co";
    expect(uniqueName(long, undefined, [long])).toBe("Alexandria Ocasio- 2");
    const names = [long];
    while (names.length < MAX_PLAYERS) names.push(uniqueName(long, undefined, names));
    expect(names.at(-1)).toBe("Alexandria Ocasio 12");
    expect(names.every((n) => n.length <= 20)).toBe(true);
  });

  it("keeps a cut, numbered long name when the seat comes back", () => {
    expect(uniqueName("Alexandria Ocasio-Co", "Alexandria Ocasio- 2", [])).toBe(
      "Alexandria Ocasio- 2",
    );
  });

  it("trims a space left at the cut", () => {
    expect(uniqueName("Ana Maria Gonzale Xy", undefined, ["Ana Maria Gonzale Xy"])).toBe(
      "Ana Maria Gonzale 2",
    );
  });
});

describe("hostId", () => {
  it("is the earliest-joined connected seat", () => {
    expect(hostId([ana, bo], new Set(["p1", "p2"]))).toBe("p1");
  });

  it("moves on while the first seat is away and comes back with it", () => {
    expect(hostId([ana, bo], new Set(["p2"]))).toBe("p2");
    expect(hostId([ana, bo], new Set(["p2", "p1"]))).toBe("p1");
  });

  it("is undefined when nobody is connected", () => {
    expect(hostId([ana, bo], none)).toBeUndefined();
  });
});

describe("dropAway", () => {
  it("keeps connected seats in join order", () => {
    const cy: Seat = { id: "p3", token: C, name: "Cy", colour: 2 };
    expect(dropAway([ana, bo, cy], new Set(["p3", "p1"]))).toEqual([ana, cy]);
  });
});

describe("freeColour", () => {
  it("gives the first four seats four colours", () => {
    let seats: Seat[] = [];
    for (const token of [A, B, C, "d".repeat(32)]) {
      seats = take(seats, { token, name: "Ana" }, none, newId).seats;
    }
    expect(seats.map((s) => s.colour)).toEqual([0, 1, 2, 3]);
  });

  it("reuses a colour freed by a seat that left", () => {
    const cy: Seat = { id: "p3", token: C, name: "Cy", colour: 2 };
    expect(freeColour([ana, cy])).toBe(1);
  });

  it("spreads colours evenly past four seats", () => {
    expect(freeColour(fullRoom.slice(0, 4))).toBe(0);
    expect(freeColour(fullRoom.slice(0, 5))).toBe(1);
  });
});
