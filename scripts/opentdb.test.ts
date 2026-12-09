import { describe, expect, it } from "vitest";
import { decode, type RawQuestion, toSourceQuestions } from "./opentdb.ts";

const b64 = (text: string) => Buffer.from(text, "utf8").toString("base64");

function raw(fields: {
  type?: string;
  question?: string;
  correct?: string;
  incorrect?: string[];
}): RawQuestion {
  return {
    type: b64(fields.type ?? "multiple"),
    difficulty: b64("easy"),
    category: b64("Geography"),
    question: b64(fields.question ?? "Which river is longest?"),
    correct_answer: b64(fields.correct ?? "Nile"),
    incorrect_answers: (fields.incorrect ?? ["Amazon", "Yangtze", "Danube"]).map(b64),
  };
}

describe("decode", () => {
  it("decodes UTF-8 with quotes, ampersands and accents", () => {
    const text = `What is the name of the "&" character in São Paulo's Café?`;
    expect(decode(b64(text))).toBe(text);
  });

  it("trims spaces around the text", () => {
    expect(decode(b64("Obelus "))).toBe("Obelus");
  });
});

describe("toSourceQuestions", () => {
  it("maps a question to the SourceQuestion shape", () => {
    expect(toSourceQuestions([raw({})], new Set())).toEqual([
      {
        category: "Geography",
        difficulty: "easy",
        question: "Which river is longest?",
        correct: "Nile",
        incorrect: ["Amazon", "Yangtze", "Danube"],
      },
    ]);
  });

  it("drops true/false questions", () => {
    expect(toSourceQuestions([raw({ type: "boolean", incorrect: ["False"] })], new Set())).toEqual(
      [],
    );
  });

  it("drops questions without exactly 3 incorrect answers", () => {
    const two = raw({ incorrect: ["Amazon", "Yangtze"] });
    const four = raw({ incorrect: ["Amazon", "Yangtze", "Danube", "Volga"] });
    expect(toSourceQuestions([two, four], new Set())).toEqual([]);
  });

  it("drops questions with an empty or repeated option", () => {
    const empty = raw({ incorrect: ["Amazon", " ", "Danube"] });
    const repeated = raw({ incorrect: ["Amazon", "Nile ", "Danube"] });
    expect(toSourceQuestions([empty, repeated], new Set())).toEqual([]);
  });

  it("drops a question already seen, ignoring case", () => {
    const seen = new Set<string>();
    const first = toSourceQuestions([raw({})], seen);
    const again = toSourceQuestions([raw({ question: "WHICH RIVER IS LONGEST? " })], seen);
    expect(first).toHaveLength(1);
    expect(again).toEqual([]);
  });
});
