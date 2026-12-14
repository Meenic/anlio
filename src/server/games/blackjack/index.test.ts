import { describe, expect, it } from "vitest";
import type { Card, TableMessage } from "../../../shared/games/blackjack";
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
    deadline: NOW + 10_000,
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
const table = (sent: ServerMessage[] | null) => sent?.[0] as TableMessage;

describe("tableMessage", () => {
  it("hides the dealer's second card until the dealer's turn", () => {
    const g = game();
    expect(tableMessage(g, NOW).dealer).toEqual(["10S"]);
    expect(tableMessage(g, NOW).results).toBeUndefined();
    g.phase = "dealer";
    g.results = {};
    expect(tableMessage(g, NOW).dealer).toEqual(["10S", "7H"]);
  });
});

describe("the blackjack module", () => {
  it("starts everyone with 1,000 chips and deals them two cards", () => {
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
    // A dealer's blackjack settles the round at once.
    for (const p of g.players) expect(p.score - (g.results?.[p.id]?.change ?? 0)).toBe(1_000);
    expect(g.hands.ana.cards).toHaveLength(2);
    expect(g.hands.bo.cards).toHaveLength(2);
    expect(table(send).hands).toEqual(g.hands);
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
    expect(g.endsAt).toBe(NOW + 5_000);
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
    blackjack.onAlarm(g, g.deadline, both);
    expect(g.hands.ana.status).toBe("stood");
    expect(g.hands.bo.status).toBe("stood");
    expect(g.phase).toBe("dealer");
  });

  it("deals the next round after the dealer's turn, and shows the results after the last", () => {
    const g = game();
    blackjack.onAlarm(g, g.deadline, both);
    blackjack.onAlarm(g, g.endsAt, both);
    expect(g.round).toBe(3);
    expect(["play", "dealer"]).toContain(g.phase);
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
