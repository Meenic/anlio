import { describe, expect, it } from "vitest";
import { dropAway, hostId, type Seat, takeSeat } from "./players";

const A = "a".repeat(32);
const B = "b".repeat(32);
const C = "c".repeat(32);

const ana: Seat = { id: "p1", token: A, name: "Ana" };
const bo: Seat = { id: "p2", token: B, name: "Bo" };

const newId = () => "new";
const none = new Set<string>();

describe("takeSeat", () => {
  it("gives a new token a new seat at the end", () => {
    const result = takeSeat([ana], { token: B, name: "Bo" }, none, newId);
    expect(result.seat).toEqual({ id: "new", token: B, name: "Bo" });
    expect(result.seats).toEqual([ana, result.seat]);
    expect(result.changed).toBe(true);
  });

  it("gives a known token its own seat back, unchanged", () => {
    const result = takeSeat([ana, bo], { token: A, name: "Ana" }, none, newId);
    expect(result.seat).toBe(ana);
    expect(result.seats).toEqual([ana, bo]);
    expect(result.changed).toBe(false);
  });

  it("keeps the seat when the same token comes back connected", () => {
    const result = takeSeat([ana], { token: A, name: "Ana" }, new Set(["p1"]), newId);
    expect(result.seat).toBe(ana);
  });

  it("renames a seat in place", () => {
    const result = takeSeat([ana, bo], { token: A, name: "Anna" }, none, newId);
    expect(result.seat).toEqual({ id: "p1", token: A, name: "Anna" });
    expect(result.seats[0]).toBe(result.seat);
    expect(result.changed).toBe(true);
  });

  it("moves an away seat to the new token when resumed", () => {
    const result = takeSeat([ana, bo], { token: C, resume: A, name: "Ana" }, none, newId);
    expect(result.seat).toEqual({ id: "p1", token: C, name: "Ana" });
    expect(result.seats).toEqual([result.seat, bo]);
    expect(result.changed).toBe(true);
  });

  it("doesn't resume a seat that is connected", () => {
    const result = takeSeat([ana], { token: C, resume: A, name: "Ana" }, new Set(["p1"]), newId);
    expect(result.seat.id).toBe("new");
    expect(result.seats).toHaveLength(2);
  });

  it("prefers the tab's own token over resume", () => {
    const result = takeSeat([ana, bo], { token: B, resume: A, name: "Bo" }, none, newId);
    expect(result.seat).toBe(bo);
  });

  it("gives an unknown resume token a new seat", () => {
    const result = takeSeat([ana], { token: C, resume: B, name: "Cy" }, none, newId);
    expect(result.seat.id).toBe("new");
  });

  it("doesn't change the list it was given", () => {
    const seats = [ana];
    takeSeat(seats, { token: A, name: "Anna" }, none, newId);
    takeSeat(seats, { token: B, name: "Bo" }, none, newId);
    expect(seats).toEqual([ana]);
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
    const cy: Seat = { id: "p3", token: C, name: "Cy" };
    expect(dropAway([ana, bo, cy], new Set(["p3", "p1"]))).toEqual([ana, cy]);
  });
});
