import { describe, expect, it } from "vitest";
import type { QuestionMessage } from "../../shared/games/trivia";
import { LANGS, MESSAGES, pickLang, questionText } from "./lang";

describe("pickLang", () => {
  it("takes the first of the browser's languages that we have", () => {
    expect(pickLang(["tr-TR", "en-US"])).toBe("tr");
    expect(pickLang(["en-GB", "tr"])).toBe("en");
    expect(pickLang(["de-DE", "TR"])).toBe("tr");
  });

  it("falls back to English", () => {
    expect(pickLang(["de-DE", "fr"])).toBe("en");
    expect(pickLang([])).toBe("en");
  });
});

describe("questionText", () => {
  const question: QuestionMessage = {
    type: "question",
    index: 0,
    text: "Capital of Türkiye?",
    options: ["Ankara", "Istanbul", "Izmir", "Bursa"],
    hard: false,
    total: 10,
    timeLimit: 15_000,
    timeLeft: 15_000,
  };
  const tr = { text: "Türkiye'nin başkenti?", options: ["Ankara", "İstanbul", "İzmir", "Bursa"] };

  it("gives the Turkish version to Turkish players", () => {
    expect(questionText({ ...question, tr }, "tr")).toEqual(tr);
  });

  it("gives English to English players, and to Turkish ones when there is no translation", () => {
    const both = { ...question, tr };
    expect(questionText(both, "en")).toBe(both);
    expect(questionText(question, "tr")).toBe(question);
  });
});

describe("Blackjack chips", () => {
  it.each([
    ["en", "1,000"],
    ["tr", "1.000"],
  ] as const)("groups four digits in %s", (lang, amount) => {
    const b = MESSAGES[lang].blackjack;
    expect(b.chips(1000)).toContain(amount);
    expect(b.bet(1000)).toContain(amount);
    expect(b.win(1000)).toContain(`+${amount}`);
    expect(b.lose(1000)).toContain(`−${amount}`);
  });
});

describe("chat phrases", () => {
  it("fit the picker's two columns in every language", () => {
    for (const lang of LANGS) {
      for (const text of Object.values(MESSAGES[lang].chat.phrases)) {
        expect(text.length, `${lang}: ${text}`).toBeLessThanOrEqual(12);
      }
    }
  });
});
