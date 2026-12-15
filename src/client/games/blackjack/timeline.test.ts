import { describe, expect, it } from "vitest";
import type { HandTable } from "../../../shared/games/blackjack";
import { dealTiming } from "../../../shared/games/blackjack-timing";
import type { Player } from "../../../shared/protocol";
import { frameAt, receiveTable, visiblePlayers } from "./timeline";

const deal: HandTable = {
  type: "table",
  phase: "dealing",
  round: 0,
  total: 5,
  timeLimit: 1500,
  timeLeft: 1500,
  bets: { bo: 50, ana: 100 },
  dealer: ["5D"],
  hands: {
    ana: { cards: ["AS", "KC"], bet: 100, status: "blackjack" },
    cy: { cards: [], bet: 0, status: "skipped" },
    bo: { cards: ["4D", "4D"], bet: 50, status: "playing" },
  },
};
const play: HandTable = { ...deal, phase: "play", timeLimit: 10000, timeLeft: 10000 };
const dealer: HandTable = {
  ...deal,
  phase: "dealer",
  timeLimit: 4650,
  timeLeft: 4650,
  dealer: ["5D", "3C", "4H", "5C"],
  hands: { ...deal.hands, bo: { cards: ["4D", "4D", "3H"], bet: 100, status: "stood" } },
  results: { ana: { change: 150, outcome: "blackjack" }, bo: { change: -100, outcome: "lose" } },
};
const players: Player[] = ["ana", "bo", "cy"].map((id) => ({
  id,
  name: id,
  isHost: false,
  watching: false,
  away: false,
  answered: false,
  score: 1000,
  colour: 0,
}));

describe("the visible table", () => {
  it("lands two passes in seat order, showing a natural only on the second landing", () => {
    const s = receiveTable(null, deal, 0, false);
    const at = (time: number) => frameAt(s, time).table as HandTable;
    expect([1, 2, 12].map((n) => dealTiming(n).duration)).toEqual([1300, 1500, 2400]);
    expect(frameAt(s, 180).flights.map((f) => f.seat)).toEqual(["ana", "bo"]);
    expect(at(219).hands.ana.cards).toEqual([]);
    expect(at(220).hands.ana).toMatchObject({ cards: ["AS"], status: "playing" });
    expect(at(386).hands.bo.cards).toEqual(["4D"]);
    expect(at(552).dealer).toEqual(["5D"]);
    expect(at(717).hands.ana.status).toBe("playing");
    expect(at(718).hands.ana.status).toBe("blackjack");
    expect(at(884).hands.bo.cards).toEqual(["4D", "4D"]);
    expect(frameAt(s, 1049).hidden).toBe(false);
    expect(frameAt(s, 1050).hidden).toBe(true);
    expect(at(1050)).toEqual(s.table);
  });

  it("never extends a deadline or restarts a flight on repeats, reload or background return", () => {
    const first = receiveTable(null, deal, 0, false);
    const repeat = receiveTable(first, deal, 500, false);
    expect(repeat.table.endsAt).toBe(1500);
    expect(frameAt(repeat, 500)).toEqual(frameAt(first, 500));
    const back = receiveTable(null, { ...deal, timeLeft: 1000 }, 500, true);
    expect(frameAt(back, 500).table).toEqual({ ...frameAt(first, 500).table, timeLeft: 1000 });
    expect(frameAt(back, 500).flights).toEqual([]);
    expect(frameAt(first, 500, 500).flights).toEqual([]);
    expect(frameAt(back, 700).flights.map((f) => f.seat)).toEqual(["bo"]);
    expect(frameAt(first, 1300, 1300).moving.size).toBe(0);
  });

  it("ignores an older table after a move, phase or round change", () => {
    const playing = receiveTable(
      null,
      {
        ...play,
        timeLeft: 8000,
        hands: { ...play.hands, bo: { ...play.hands.bo, cards: ["4D", "4D", "3H"] } },
      },
      0,
      false,
    );
    expect(receiveTable(playing, play, 50, false)).toBe(playing);
    const settling = receiveTable(playing, dealer, 100, false);
    expect(receiveTable(settling, play, 150, false)).toBe(settling);
    const next = receiveTable(settling, { ...deal, round: 1 }, 5000, false);
    expect(receiveTable(next, dealer, 5100, false)).toBe(next);
    expect(receiveTable(next, dealer, 5100, true).table.round).toBe(0);
  });

  it("shows the final Double immediately, then flips, draws, holds and pays together", () => {
    const s = receiveTable(receiveTable(null, play, 0, false), dealer, 1000, false);
    const at = (ms: number) => frameAt(s, 1000 + ms);
    expect(at(0).moving.has("bo")).toBe(true);
    expect(at(0).table).toMatchObject({ hands: dealer.hands, dealer: ["5D"] });
    expect(at(200).flip).toBe("back");
    expect(at(350).flip).toBe("face");
    expect(at(500).flip).toBeUndefined();
    expect(at(899).table).toMatchObject({ dealer: ["5D", "3C"] });
    expect(at(900).table).toMatchObject({ dealer: ["5D", "3C", "4H"] });
    expect(at(1300).table).toMatchObject({ dealer: dealer.dealer });
    const paid = players.map((p) => ({
      ...p,
      score: p.score + (dealer.results?.[p.id]?.change ?? 0),
    }));
    expect(visiblePlayers(players, "play", s.table, at(0))).toEqual(players);
    expect(visiblePlayers(paid, "dealer", s.table, at(1649))).toEqual(players);
    expect((at(1649).table as HandTable).results).toBeUndefined();
    expect(at(1650).table).toMatchObject({ results: dealer.results });
    expect(visiblePlayers(paid, "dealer", s.table, at(1650))).toEqual(paid);
    expect([1649, 1650, 2650, 3650, 4650].map((t) => at(t).seconds)).toEqual([0, 3, 2, 1, 0]);
  });

  it("skips past moves, flips and payouts when catching up", () => {
    const s = receiveTable(null, { ...dealer, timeLeft: 4350 }, 0, true);
    expect(frameAt(s, 0).moving.size).toBe(0);
    expect(frameAt(s, 0).flip).toBeUndefined();
    expect(frameAt(s, 1400).paying).toBe(true);
    expect(frameAt(s, 1400, 1400).paying).toBe(false);
    const back = receiveTable(s, { ...dealer, timeLeft: 2950 }, 1400, true);
    expect(frameAt(back, 1400)).toMatchObject({
      paying: false,
      seconds: 3,
      table: { results: dealer.results },
    });
  });

  it("keeps a Hit readable immediately and skips finishing motion near the deadline", () => {
    const s = receiveTable(null, play, 0, false);
    const hit: HandTable = {
      ...play,
      hands: { ...play.hands, bo: { ...play.hands.bo, cards: ["4D", "4D", "3S"] } },
    };
    for (const now of [500, 9900]) {
      const updated = receiveTable(s, { ...hit, timeLeft: 10000 - now }, now, false);
      expect(frameAt(updated, now).table).toMatchObject({ hands: hit.hands });
      expect(frameAt(updated, now).moving.has("bo")).toBe(now === 500);
      expect(frameAt(receiveTable(updated, hit, now + 200, false), now + 200).moving.size).toBe(0);
    }
  });
});
