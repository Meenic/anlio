import { describe, expect, it } from "vitest";
import type { Card, HandTable } from "../../../shared/games/blackjack";
import { loadGame } from "..";
import type { ServerMessage } from "../../../shared/protocol";
import { blackjack, tableMessage } from ".";
import type { Game } from "./game";

const NOW = 1_000_000;

// Ana and Bo mid-round, with `shoe` drawn from its end.
function game(shoe: Card[] = []): Game {
  return {
    kind: "blackjack",
    phase: "play",
    rounds: 10,
    timeLimit: 20_000,
    round: 2,
    bets: { ana: 100, bo: 100 },
    previousBets: {},
    endsAt: NOW + 10_000,
    players: [
      { id: "ana", name: "Ana", score: 1_000 },
      { id: "bo", name: "Bo", score: 1_000 },
    ],
    shoe,
    dealer: ["10S", "7H"],
    hands: {
      ana: { cards: ["10D", "9C"], bet: 100, status: "playing" },
      bo: { cards: ["5S", "6H"], bet: 100, status: "playing" },
    },
    results: null,
  };
}

const hit = { type: "move", round: 2, cardCount: 2, move: "hit" } as const;
const stand = { ...hit, move: "stand" } as const;
const both = new Set(["ana", "bo"]);
const table = (sent: ServerMessage[] | null) => sent?.[0] as HandTable;

describe("tableMessage", () => {
  it("keeps the opening stake on catch-up after a Double", () => {
    const g = game(["8D"]);
    blackjack.act(g, "bo", { ...hit, move: "double" }, NOW, both);
    expect(blackjack.catchUp(g, NOW)[0]).toMatchObject({
      phase: "play",
      bets: { bo: 100 },
      hands: { bo: { bet: 200, status: "stood" } },
    });
  });

  it("hides the dealer's second card until the dealer's turn", () => {
    const g = game();
    expect(tableMessage(g, NOW)).toMatchObject({ dealer: ["10S"] });
    expect(tableMessage(g, NOW)).not.toHaveProperty("results");
    g.phase = "dealer";
    g.results = {};
    expect(tableMessage(g, NOW)).toMatchObject({ dealer: ["10S", "7H"] });
  });
});

describe("the blackjack module", () => {
  it("starts everyone with 1,000 chips and 12 seconds to bet", () => {
    const players = [
      { id: "ana", name: "Ana", score: 0 },
      { id: "bo", name: "Bo", score: 0 },
    ];
    const { game: g, send } = blackjack.start(
      { game: "blackjack", rounds: 5, timeLimit: 15_000 },
      players,
      {} as SyncKvStorage,
      NOW,
    );
    expect(g.players.map((p) => p.score)).toEqual([1000, 1000]);
    expect(g.endsAt).toBe(NOW + 12_000);
    expect(send).toEqual([
      {
        type: "table",
        phase: "betting",
        round: 0,
        total: 5,
        timeLimit: 12_000,
        timeLeft: 12_000,
        bets: {},
        previousBets: {},
      },
    ]);
  });

  it("only accepts one legal, timely bet from a player in this round", () => {
    const g = game();
    const bet = { type: "bet", round: 3, amount: 37 } as const;
    expect(blackjack.act(g, "ana", { ...bet, round: 2 }, NOW, both)).toBeNull();
    g.phase = "dealer";
    blackjack.onAlarm(g, NOW, both);
    g.players[0].score = 37;
    expect(blackjack.act(g, "ana", bet, g.endsAt + 1, both)).toBeNull();
    expect(blackjack.act(g, "cy", bet, NOW, both)).toBeNull();
    expect(blackjack.act(g, "ana", { ...bet, round: 2 }, NOW, both)).toBeNull();
    for (const amount of [0, 5, 15, 38, 40, 500]) {
      expect(blackjack.act(g, "ana", { ...bet, amount }, NOW, both)).toBeNull();
    }
    blackjack.act(g, "ana", bet, NOW, both);
    expect(blackjack.act(g, "ana", { ...bet, amount: 10 }, NOW, both)).toBeNull();
    expect(g.bets).toEqual({ ana: 37 });
    expect(g.players[0].score).toBe(37);
    expect(blackjack.done(g, "ana")).toBe(true);
    expect(blackjack.done(g, "bo")).toBe(false);
  });

  it("counts an empty round once and keeps the last opening stakes", () => {
    const g = game();
    g.phase = "dealer";
    blackjack.onAlarm(g, NOW, both);
    expect(blackjack.onLeave(g, NOW, new Set(["watcher"]))).toBeNull();
    blackjack.onAlarm(g, g.endsAt, both);
    expect(g).toMatchObject({
      round: 4,
      phase: "betting",
      bets: {},
      previousBets: { ana: 100, bo: 100 },
      shoe: [],
      hands: {},
      dealer: [],
    });
    g.round = 9;
    expect(blackjack.onAlarm(g, g.endsAt, both)[0].type).toBe("results");
  });

  it("finishes early after everyone runs out of chips", () => {
    const g = game();
    for (const p of g.players) p.score = 0;
    g.phase = "dealer";
    expect(blackjack.onAlarm(g, NOW, both)[0].type).toBe("results");
  });

  it.each(["play", "dealer"])("resumes a stored D53 %s without paying twice", (phase) => {
    const old = game();
    old.hands.ana.bet = 200;
    if (phase === "dealer") blackjack.onAlarm(old, old.endsAt, both);
    const { bets: _bets, previousBets: _previousBets, ...stored } = old;
    const g = loadGame({ ...stored, deadline: NOW + 10_000 });
    if (g?.kind !== "blackjack") throw new Error("missing game");
    expect(table(blackjack.catchUp(g, NOW)).hands.ana.bet).toBe(200);
    if (phase === "play") blackjack.onAlarm(g, g.endsAt, both);
    expect(table(blackjack.catchUp(g, NOW)).results?.ana.change).toBe(200);
    blackjack.onAlarm(g, g.endsAt, both);
    expect(g.players[0].score).toBe(1200);
    expect(g).toMatchObject({ phase: "betting", bets: {}, previousBets: {} });
  });

  it("starts a full clock after the deal and skips it when only a natural is connected", () => {
    const g = game();
    g.phase = "dealing";
    g.hands.ana = { cards: ["AS", "KD"], status: "blackjack", bet: 100 };
    expect(blackjack.act(g, "bo", hit, NOW, both)).toBeNull();
    expect(blackjack.onLeave(g, NOW, new Set(["ana"]))).toBeNull();
    const solo = structuredClone(g);
    expect(table(blackjack.onAlarm(solo, solo.endsAt, new Set(["ana"])))).toMatchObject({
      phase: "dealer",
      results: { ana: { change: 150 } },
    });
    const late = g.endsAt + 500;
    expect(table(blackjack.onAlarm(g, late, both))).toMatchObject({
      phase: "play",
      timeLeft: 20_000,
    });
    expect(g.endsAt).toBe(late + 20_000);
  });

  it("sends the final bust with the flip and skips draws if every bettor busts", () => {
    const g = game(["8S", "KD"]);
    g.dealer = ["3D", "5S"];
    g.hands.ana = { cards: [], bet: 0, status: "skipped" };
    delete g.bets.ana;
    g.hands.bo.cards = ["7S", "6H"];
    expect(table(blackjack.act(g, "bo", hit, NOW, both))).toMatchObject({
      phase: "dealer",
      dealer: ["3D", "5S"],
      hands: { bo: { cards: ["7S", "6H", "KD"], status: "bust" } },
      results: { bo: { change: -100 } },
    });
    expect(g.shoe).toEqual(["8S"]);
  });

  it("budgets a flip, each draw, the final total and three seconds to read payouts", () => {
    const g = game(["5S", "4D"]);
    g.dealer = ["3D", "5S"];
    expect(table(blackjack.onAlarm(g, NOW, both))).toMatchObject({
      phase: "dealer",
      dealer: ["3D", "5S", "4D", "5S"],
      timeLimit: 4650,
      timeLeft: 4650,
    });
    expect(table(blackjack.catchUp(g, NOW + 750)).timeLeft).toBe(3900);
  });

  it("deals a hit to the player and tells everyone", () => {
    const g = game(["4C"]);
    const sent = blackjack.act(g, "bo", hit, NOW, both);
    expect(g.hands.bo.cards).toEqual(["5S", "6H", "4C"]);
    expect(table(sent).hands.bo.cards).toEqual(["5S", "6H", "4C"]);
    expect(blackjack.done(g, "bo")).toBe(false);
  });

  it("ignores a second move on the same cards, then accepts a fresh hit", () => {
    const g = game(["2H", "4C"]);
    blackjack.act(g, "bo", hit, NOW, both);
    expect(blackjack.act(g, "bo", hit, NOW, both)).toBeNull();
    expect(blackjack.act(g, "bo", stand, NOW, both)).toBeNull();
    expect(g.shoe).toEqual(["2H"]);
    blackjack.act(g, "bo", { ...hit, cardCount: 3 }, NOW, both);
    expect(g.hands.bo.cards).toEqual(["5S", "6H", "4C", "2H"]);
  });

  it("ignores moves from another round, after the deadline, or not allowed", () => {
    const g = game(["4C"]);
    expect(blackjack.act(g, "bo", { ...hit, round: 1 }, NOW, both)).toBeNull();
    const late = NOW + 10_001;
    expect(blackjack.act(g, "bo", hit, late, both)).toBeNull();
    expect(blackjack.act(g, "cy", hit, NOW, both)).toBeNull();
    g.hands.bo.status = "stood";
    expect(blackjack.act(g, "bo", hit, NOW, both)).toBeNull();
    expect(g.shoe).toEqual(["4C"]);
  });

  it("goes to the dealer's turn once every connected player is done", () => {
    const g = game(["4C"]);
    blackjack.act(g, "ana", stand, NOW, both);
    expect(g.phase).toBe("play");
    const sent = blackjack.act(g, "bo", stand, NOW, both);
    expect(g.phase).toBe("dealer");
    expect(g.endsAt).toBe(NOW + 3_850);
    // Ana's 19 beats 17; Bo's 11 loses.
    expect(table(sent).results).toEqual({
      ana: { outcome: "win", change: 100 },
      bo: { outcome: "lose", change: -100 },
    });
    expect(g.players.map((p) => p.score)).toEqual([1_100, 900]);
  });

  it("doesn't wait for a player who is away", () => {
    const g = game();
    const sent = blackjack.act(g, "ana", stand, NOW, new Set(["ana"]));
    expect(g.phase).toBe("dealer");
    expect(g.hands.bo.status).toBe("stood");
    expect(table(sent).dealer).toEqual(["10S", "7H"]);
  });

  it("stands every hand still playing at the deadline", () => {
    const g = game();
    blackjack.onAlarm(g, g.endsAt, both);
    expect(g.hands.ana.status).toBe("stood");
    expect(g.hands.bo.status).toBe("stood");
    expect(g.phase).toBe("dealer");
  });

  it("opens bets after the dealer's turn, and shows the results after the last", () => {
    const g = game();
    blackjack.onAlarm(g, g.endsAt, both);
    blackjack.onAlarm(g, g.endsAt, both);
    expect(g.round).toBe(3);
    expect(g.phase).toBe("betting");
    g.round = 9;
    g.phase = "dealer";
    const sent = blackjack.onAlarm(g, g.endsAt, both);
    expect(g.phase).toBe("results");
    expect(sent[0].type).toBe("results");
  });

  it("ends the round when the last player still playing leaves", () => {
    const g = game();
    g.hands.ana.status = "stood";
    expect(blackjack.onLeave(g, NOW, new Set(["ana"]))?.[0].type).toBe("table");
    expect(g.phase).toBe("dealer");
  });

  it("marks done the players who stood, went bust, got a natural or are out", () => {
    const g = game();
    expect(blackjack.done(g, "ana")).toBe(false);
    for (const status of ["stood", "bust", "blackjack", "out"] as const) {
      g.hands.ana.status = status;
      expect(blackjack.done(g, "ana")).toBe(true);
    }
    expect(blackjack.done(g, "cy")).toBe(false);
    g.phase = "dealer";
    expect(blackjack.done(g, "ana")).toBe(false);
  });
});

describe("blackjack's messages", () => {
  it("checks the shape of a bet", () => {
    const bet = { type: "bet", round: 0, amount: 100 };
    expect(blackjack.parseIntent(bet)).toEqual(bet);
    for (const amount of [0, -1, undefined, "10", 10.1, Infinity]) {
      expect(blackjack.parseIntent({ ...bet, amount })).toBeNull();
    }
  });

  it("accepts a move", () => {
    const double = { ...hit, round: 0, move: "double" };
    expect(blackjack.parseIntent(double)).toEqual(double);
  });

  it("refuses a broken move", () => {
    for (const round of [-1, 1.5, "1"]) {
      expect(blackjack.parseIntent({ ...hit, round })).toBeNull();
    }
    for (const cardCount of [undefined, 1, 2.5, "2"]) {
      expect(blackjack.parseIntent({ ...hit, cardCount })).toBeNull();
    }
    expect(blackjack.parseIntent({ ...hit, move: "split" })).toBeNull();
    expect(blackjack.parseIntent({ ...hit, move: undefined })).toBeNull();
  });

  it("checks the settings", () => {
    expect(blackjack.parseSettings({ rounds: 5, timeLimit: 30_000 })).toEqual({
      game: "blackjack",
      rounds: 5,
      timeLimit: 30_000,
    });
    expect(blackjack.parseSettings({ rounds: 7, timeLimit: 30_000 })).toBeNull();
    expect(blackjack.parseSettings({ rounds: 5, timeLimit: 25_000 })).toBeNull();
  });
});
