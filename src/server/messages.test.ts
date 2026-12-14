import { describe, expect, it } from "vitest";
import { CHAT_IDS, NAME_MAX_LENGTH } from "../shared/protocol";
import { cleanName, MAX_MESSAGE_LENGTH, parseClientMessage } from "./messages";

const parse = (value: unknown) => parseClientMessage(JSON.stringify(value));
const TOKEN = "0123456789abcdef0123456789abcdef";
const OTHER = "fedcba9876543210fedcba9876543210";
const SETTINGS = { game: "trivia", count: 5, timeLimit: 10_000, category: "football" };

describe("parseClientMessage", () => {
  it("accepts every client message in its right shape", () => {
    expect(parse({ type: "join", name: "Ana", token: TOKEN })).toEqual({
      type: "join",
      name: "Ana",
      token: TOKEN,
    });
    expect(parse({ type: "join", name: "Ana", token: TOKEN, resume: OTHER })).toEqual({
      type: "join",
      name: "Ana",
      token: TOKEN,
      resume: OTHER,
    });
    expect(parse({ type: "start" })).toEqual({ type: "start" });
    expect(parse({ type: "settings", ...SETTINGS })).toEqual({ type: "settings", ...SETTINGS });
    expect(parse({ type: "answer", questionIndex: 3, choice: 2 })).toEqual({
      type: "answer",
      questionIndex: 3,
      choice: 2,
    });
    expect(parse({ type: "playAgain" })).toEqual({ type: "playAgain" });
    expect(parse({ type: "move", round: 0, cardCount: 2, move: "hit" })).toEqual({
      type: "move",
      round: 0,
      cardCount: 2,
      move: "hit",
    });
    expect(parse({ type: "settings", game: "blackjack", rounds: 5, timeLimit: 10_000 })).toEqual({
      type: "settings",
      game: "blackjack",
      rounds: 5,
      timeLimit: 10_000,
    });
  });

  it("drops unknown fields", () => {
    expect(parse({ type: "start", settings: { count: 99 } })).toEqual({ type: "start" });
    expect(parse({ type: "settings", ...SETTINGS, difficulty: "easy" })).toEqual({
      type: "settings",
      ...SETTINGS,
    });
    expect(parse({ type: "settings", ...SETTINGS, rounds: 3 })).toEqual({
      type: "settings",
      ...SETTINGS,
    });
    expect(parse({ type: "join", name: "Ana", token: TOKEN, isHost: true })).toEqual({
      type: "join",
      name: "Ana",
      token: TOKEN,
    });
  });

  it("refuses anything that isn't a JSON object string", () => {
    expect(parseClientMessage(new ArrayBuffer(8))).toBeNull();
    expect(parseClientMessage("not json")).toBeNull();
    expect(parseClientMessage("null")).toBeNull();
    expect(parseClientMessage('"start"')).toBeNull();
    expect(parseClientMessage("42")).toBeNull();
    expect(parse([{ type: "start" }])).toBeNull();
  });

  it("refuses a message over the length cap", () => {
    const name = "a".repeat(MAX_MESSAGE_LENGTH);
    expect(parse({ type: "join", name, token: TOKEN })).toBeNull();
  });

  it("refuses a missing or unknown type", () => {
    expect(parse({})).toBeNull();
    expect(parse({ type: "reveal" })).toBeNull();
    expect(parse({ type: "START" })).toBeNull();
  });

  it("refuses a join without a string name", () => {
    expect(parse({ type: "join", token: TOKEN })).toBeNull();
    expect(parse({ type: "join", name: 7, token: TOKEN })).toBeNull();
    expect(parse({ type: "join", name: null, token: TOKEN })).toBeNull();
  });

  it("refuses a join with a missing or malformed token", () => {
    expect(parse({ type: "join", name: "Ana" })).toBeNull();
    expect(parse({ type: "join", name: "Ana", token: 7 })).toBeNull();
    expect(parse({ type: "join", name: "Ana", token: TOKEN.slice(1) })).toBeNull();
    expect(parse({ type: "join", name: "Ana", token: `${TOKEN}0` })).toBeNull();
    expect(parse({ type: "join", name: "Ana", token: TOKEN.toUpperCase() })).toBeNull();
    expect(parse({ type: "join", name: "Ana", token: "g".repeat(32) })).toBeNull();
  });

  it("refuses a join with a malformed resume token", () => {
    expect(parse({ type: "join", name: "Ana", token: TOKEN, resume: null })).toBeNull();
    expect(parse({ type: "join", name: "Ana", token: TOKEN, resume: "abc" })).toBeNull();
  });

  it("refuses an answer with a bad question index", () => {
    expect(parse({ type: "answer", choice: 0 })).toBeNull();
    expect(parse({ type: "answer", questionIndex: -1, choice: 0 })).toBeNull();
    expect(parse({ type: "answer", questionIndex: 1.5, choice: 0 })).toBeNull();
    expect(parse({ type: "answer", questionIndex: "1", choice: 0 })).toBeNull();
  });

  it("refuses an answer with a choice outside the four options", () => {
    expect(parse({ type: "answer", questionIndex: 0 })).toBeNull();
    expect(parse({ type: "answer", questionIndex: 0, choice: -1 })).toBeNull();
    expect(parse({ type: "answer", questionIndex: 0, choice: 4 })).toBeNull();
    expect(parse({ type: "answer", questionIndex: 0, choice: 0.5 })).toBeNull();
    expect(parse({ type: "answer", questionIndex: 0, choice: "2" })).toBeNull();
  });

  it("refuses settings with a count that isn't one of the choices", () => {
    for (const count of [undefined, 0, 7, 10.5, 100, "10", null]) {
      expect(parse({ type: "settings", ...SETTINGS, count })).toBeNull();
    }
  });

  it("refuses settings with a time limit that isn't one of the choices", () => {
    for (const timeLimit of [undefined, 0, 15, 12_000, 15_000.5, "15000"]) {
      expect(parse({ type: "settings", ...SETTINGS, timeLimit })).toBeNull();
    }
  });

  it("takes settings without a game as trivia's", () => {
    const { game: _, ...old } = SETTINGS;
    expect(parse({ type: "settings", ...old })).toEqual({ type: "settings", ...SETTINGS });
  });

  it("refuses settings for an unknown game", () => {
    for (const game of [null, "", "chess", "Trivia"]) {
      expect(parse({ type: "settings", ...SETTINGS, game })).toBeNull();
    }
  });

  it("refuses settings with an unknown category", () => {
    for (const category of [undefined, "", "music", "Football", "ANY", "toString", 3]) {
      expect(parse({ type: "settings", ...SETTINGS, category })).toBeNull();
    }
  });

  it("accepts every chat id in the list, and only its id", () => {
    for (const id of CHAT_IDS) {
      expect(parse({ type: "chat", id })).toEqual({ type: "chat", id });
    }
    expect(parse({ type: "chat", id: "gg", text: "<b>free text</b>" })).toEqual({
      type: "chat",
      id: "gg",
    });
  });

  it("refuses a chat with an id that isn't in the list", () => {
    for (const id of [undefined, "", "GG", "Hi!", "👍", "toString", 0, null, ["gg"]]) {
      expect(parse({ type: "chat", id })).toBeNull();
    }
    expect(parse({ type: "chat", text: "hello" })).toBeNull();
  });
});

describe("CHAT_IDS", () => {
  it("has unique ids", () => {
    expect(new Set(CHAT_IDS).size).toBe(CHAT_IDS.length);
  });
});

describe("cleanName", () => {
  it("keeps a plain name", () => {
    expect(cleanName("Ana")).toBe("Ana");
  });

  it("strips tags and stray angle brackets", () => {
    expect(cleanName("<b>Ana</b>")).toBe("Ana");
    expect(cleanName('<img src=x onerror="alert(1)">Bo')).toBe("Bo");
    expect(cleanName("a > b < c")).toBe("a b c");
  });

  it("strips control characters", () => {
    expect(cleanName("A\u0000n\u0007a")).toBe("Ana");
  });

  it("collapses and trims whitespace", () => {
    expect(cleanName("  Ana \t\n  Lu  ")).toBe("Ana Lu");
  });

  it("caps the length and trims after the cap", () => {
    expect(cleanName("x".repeat(50))).toHaveLength(NAME_MAX_LENGTH);
    expect(cleanName(`${"x".repeat(NAME_MAX_LENGTH - 1)} yz`)).toBe(
      "x".repeat(NAME_MAX_LENGTH - 1),
    );
  });

  it("gives an empty name for only spaces or only markup", () => {
    expect(cleanName("   ")).toBe("");
    expect(cleanName("<i></i>")).toBe("");
  });
});
