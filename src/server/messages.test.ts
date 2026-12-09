import { describe, expect, it } from "vitest";
import { NAME_MAX_LENGTH } from "../shared/protocol";
import { cleanName, MAX_MESSAGE_LENGTH, parseClientMessage } from "./messages";

const parse = (value: unknown) => parseClientMessage(JSON.stringify(value));

describe("parseClientMessage", () => {
  it("accepts every client message in its right shape", () => {
    expect(parse({ type: "join", name: "Ana" })).toEqual({ type: "join", name: "Ana" });
    expect(parse({ type: "start" })).toEqual({ type: "start" });
    expect(parse({ type: "answer", questionIndex: 3, choice: 2 })).toEqual({
      type: "answer",
      questionIndex: 3,
      choice: 2,
    });
    expect(parse({ type: "playAgain" })).toEqual({ type: "playAgain" });
  });

  it("drops unknown fields", () => {
    expect(parse({ type: "start", settings: { count: 99 } })).toEqual({ type: "start" });
    expect(parse({ type: "join", name: "Ana", isHost: true })).toEqual({
      type: "join",
      name: "Ana",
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
    expect(parse({ type: "join", name })).toBeNull();
  });

  it("refuses a missing or unknown type", () => {
    expect(parse({})).toBeNull();
    expect(parse({ type: "reveal" })).toBeNull();
    expect(parse({ type: "START" })).toBeNull();
  });

  it("refuses a join without a string name", () => {
    expect(parse({ type: "join" })).toBeNull();
    expect(parse({ type: "join", name: 7 })).toBeNull();
    expect(parse({ type: "join", name: null })).toBeNull();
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
