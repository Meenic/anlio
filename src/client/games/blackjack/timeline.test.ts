import { describe, expect, it } from "vitest";
import type { HandTable } from "../../../shared/games/blackjack";
import { dealTiming } from "../../../shared/games/blackjack-timing";
import type { Player } from "../../../shared/protocol";
import { tableSounds } from "./result";
import { frameAt, receiveTable, visiblePlayers } from "./timeline";

const deal: HandTable = {
  type: "table",
  phase: "dealing",
  round: 0,
  total: 5,
  timeLimit: 1800,
  timeLeft: 1800,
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
  timeLimit: 5950,
  timeLeft: 5950,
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

describe("table sounds", () => {
  it("places each bet only on confirmation, including the bet that starts the deal", () => {
    const open = {
      type: "table",
      phase: "betting",
      round: 0,
      total: 5,
      timeLimit: 12000,
      timeLeft: 12000,
      bets: {},
      previousBets: {},
    } as const;
    const first = receiveTable(null, open, 0, false);
    const bet = receiveTable(first, { ...open, bets: { bo: 50 } }, 50, false);
    const next = receiveTable(bet, deal, 100, false);
    const before = frameAt(first, 0);
    const confirmed = frameAt(bet, 50);
    const dealing = frameAt(next, 100);
    expect(tableSounds(before, confirmed, "ana")).toEqual([]);
    expect(tableSounds(before, confirmed, "bo")).toEqual(["place"]);
    expect(tableSounds(confirmed, dealing, "bo")).toEqual([]);
    expect(tableSounds(confirmed, dealing, "ana")).toEqual(["place"]);
    expect(tableSounds(dealing, dealing, "ana")).toEqual([]);
  });

  it("starts paper before landing, keeping the natural on the visible card", () => {
    const s = receiveTable(null, deal, 0, false);
    const at = (ms: number) => frameAt(s, ms);
    expect(at(0).next).toBe(164);
    expect(tableSounds(at(0), at(164), "ana")).toEqual(["slide"]);
    expect(tableSounds(at(164), at(220), "ana")).toEqual([]);
    expect(tableSounds(at(0), at(220), "ana")).toEqual(["slide"]);
    expect(tableSounds(at(841), at(842), "ana")).toEqual(["slide"]);
    expect(tableSounds(at(842), at(898), "ana")).toEqual(["natural"]);
  });

  it("does not replay a slide when returning between its start and landing", () => {
    const s = receiveTable(null, deal, 0, false);
    const back = receiveTable(s, { ...deal, timeLeft: 1600 }, 200, true);
    for (const at of [(ms: number) => frameAt(s, ms, 200), (ms: number) => frameAt(back, ms)]) {
      expect(tableSounds(at(200), at(220), "ana")).toEqual([]);
      expect(tableSounds(at(220), at(616), "ana")).toEqual(["slide"]);
    }
  });

  it("plays four landings per bettor in a full room and accents only their own natural", () => {
    const ids = Array.from({ length: 12 }, (_, i) => String(i));
    const full = receiveTable(
      null,
      {
        ...deal,
        timeLimit: 2400,
        timeLeft: 2400,
        hands: Object.fromEntries(
          ids.map((id) => [id, id === "0" ? deal.hands.ana : deal.hands.bo]),
        ),
        bets: Object.fromEntries(ids.map((id) => [id, 50])),
      },
      0,
      false,
    );
    const sounds = (id: string) => {
      let frame = frameAt(full, 0);
      const heard = [];
      while (Number.isFinite(frame.next)) {
        const next = frameAt(full, frame.next);
        heard.push(...tableSounds(frame, next, id));
        frame = next;
      }
      return heard;
    };
    expect(sounds("0")).toEqual(["slide", "slide", "slide", "natural", "slide"]);
    expect(sounds("11")).toEqual(["slide", "slide", "slide", "slide"]);
    expect(sounds("watcher")).toEqual([]);
  });

  it("plays the last Double, flip, draws and payout once, leaving friends' moves quiet", () => {
    const s = receiveTable(null, play, 0, false);
    const end = receiveTable(s, dealer, 1000, false);
    const at = (ms: number) => frameAt(end, 1000 + ms);
    expect(tableSounds(frameAt(s, 0), at(0), "bo")).toEqual(["place", "slide"]);
    expect(tableSounds(frameAt(s, 0), at(0), "ana")).toEqual([]);
    const cue = (ms: number) => tableSounds(at(ms - 1), at(ms), "bo");
    expect(cue(200)).toEqual([]);
    expect(cue(575)).toEqual(["flip"]);
    expect(cue(1244)).toEqual(["slide"]);
    expect(cue(1300)).toEqual([]);
    expect(cue(1850)).toEqual([]);
    expect(cue(2450)).toEqual(["lose"]);
    expect(cue(2451)).toEqual([]);
    // A stalled frame can skip both the last draw and the payout animation.
    expect(tableSounds(at(1849), at(2850), "bo")).toEqual([]);
    expect(tableSounds(at(2449), at(2450), "ana")).toEqual(["win"]);
    expect(tableSounds(at(2449), at(2450), "cy")).toEqual([]);
  });

  it("accents a dealer natural at reveal and returns a push at payout", () => {
    const s = receiveTable(
      null,
      {
        ...dealer,
        dealer: ["AS", "KS"],
        timeLeft: 4850,
        timeLimit: 4850,
        results: { ana: { outcome: "push", change: 0 } },
      },
      0,
      false,
    );
    expect(tableSounds(frameAt(s, 574), frameAt(s, 575), "ana")).toEqual(["flip", "natural"]);
    expect(tableSounds(frameAt(s, 1349), frameAt(s, 1350), "ana")).toEqual(["push"]);
  });

  it("skips elapsed sounds on return and rejoin, then resumes at the next landing", () => {
    const s = receiveTable(null, deal, 0, false);
    const back = receiveTable(s, { ...deal, timeLeft: 800 }, 1000, true);
    for (const at of [(ms: number) => frameAt(s, ms, 1000), (ms: number) => frameAt(back, ms)]) {
      expect(tableSounds(frameAt(s, 0), at(1000), "ana")).toEqual([]);
      expect(tableSounds(at(1000), at(1350), "ana")).toEqual(["slide"]);
    }
  });
});

describe("the visible table", () => {
  it("lands two passes in seat order, showing a natural only on the second landing", () => {
    const s = receiveTable(null, deal, 0, false);
    const at = (time: number) => frameAt(s, time).table as HandTable;
    expect([1, 2, 12].map((n) => dealTiming(n).duration)).toEqual([1600, 1800, 2400]);
    expect(frameAt(s, 226).flights.map((f) => f.seat)).toEqual(["bo"]);
    expect(at(219).hands.ana.cards).toEqual([]);
    expect(at(220).hands.ana).toMatchObject({ cards: ["AS"], status: "playing" });
    expect(at(446).hands.bo.cards).toEqual(["4D"]);
    expect(at(672).dealer).toEqual(["5D"]);
    expect(at(897).hands.ana.status).toBe("playing");
    expect(at(898).hands.ana.status).toBe("blackjack");
    expect(at(1124).hands.bo.cards).toEqual(["4D", "4D"]);
    expect(frameAt(s, 1349).hidden).toBe(false);
    expect(frameAt(s, 1350).hidden).toBe(true);
    expect(at(1350)).toEqual(s.table);
  });

  it("never extends a deadline or restarts a flight on repeats, reload or background return", () => {
    const first = receiveTable(null, deal, 0, false);
    const repeat = receiveTable(first, deal, 500, false);
    expect(repeat.table.endsAt).toBe(1800);
    expect(frameAt(repeat, 500)).toEqual(frameAt(first, 500));
    const back = receiveTable(null, { ...deal, timeLeft: 1300 }, 500, true);
    expect(frameAt(back, 500).table).toEqual({ ...frameAt(first, 500).table, timeLeft: 1300 });
    expect(frameAt(back, 500).flights).toEqual([]);
    expect(frameAt(first, 500, 500).flights).toEqual([]);
    expect(frameAt(back, 920).flights.map((f) => f.seat)).toEqual(["bo"]);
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
    expect(at(399).flip).toBeUndefined();
    expect(at(400).flip).toBe("back");
    expect(at(575).flip).toBe("face");
    expect(at(750).flip).toBeUndefined();
    expect(at(1299).table).toMatchObject({ dealer: ["5D", "3C"] });
    expect(at(1300).table).toMatchObject({ dealer: ["5D", "3C", "4H"] });
    expect(at(1850).table).toMatchObject({ dealer: dealer.dealer });
    const paid = players.map((p) => ({
      ...p,
      score: p.score + (dealer.results?.[p.id]?.change ?? 0),
    }));
    expect(visiblePlayers(players, "play", s.table, at(0))).toEqual(players);
    expect(visiblePlayers(paid, "dealer", s.table, at(2449))).toEqual(players);
    expect((at(2449).table as HandTable).results).toBeUndefined();
    expect(at(2450).table).toMatchObject({ results: dealer.results });
    expect(visiblePlayers(paid, "dealer", s.table, at(2450))).toEqual(paid);
    expect([2449, 2450, 2950, 3950, 4950, 5950].map((t) => at(t).seconds)).toEqual([
      0, 4, 3, 2, 1, 0,
    ]);
  });

  it("skips past moves, flips and payouts when catching up", () => {
    const s = receiveTable(null, { ...dealer, timeLeft: 5450 }, 0, true);
    expect(frameAt(s, 0).moving.size).toBe(0);
    expect(frameAt(s, 0).flip).toBeUndefined();
    expect(frameAt(s, 2000).paying).toBe(true);
    expect(frameAt(s, 2000, 2000).paying).toBe(false);
    const back = receiveTable(s, { ...dealer, timeLeft: 3450 }, 2000, true);
    expect(frameAt(back, 2000)).toMatchObject({
      paying: false,
      seconds: 4,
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
      expect(tableSounds(frameAt(s, 0), frameAt(updated, now), "bo")).toEqual(["slide"]);
      expect(tableSounds(frameAt(s, 0), frameAt(updated, now), "ana")).toEqual([]);
      expect(frameAt(updated, now).table).toMatchObject({ hands: hit.hands });
      expect(frameAt(updated, now).moving.has("bo")).toBe(now === 500);
      expect(frameAt(receiveTable(updated, hit, now + 200, false), now + 200).moving.size).toBe(0);
    }
  });
});
