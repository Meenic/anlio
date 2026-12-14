import { createContext, useContext } from "react";
import type { QuestionMessage, QuestionText } from "../../shared/games/trivia";
import { en, type Messages } from "./en";
import { tr } from "./tr";

export const LANGS = ["en", "tr"] as const;

export type Lang = (typeof LANGS)[number];

export const MESSAGES: Record<Lang, Messages> = { en, tr };

// Each language's name in its own words.
export const LANG_NAMES: Record<Lang, string> = { en: "English", tr: "Türkçe" };

export function isLang(value: unknown): value is Lang {
  return LANGS.some((l) => l === value);
}

// The first of the browser's languages that we have, else English.
export function pickLang(languages: readonly string[]): Lang {
  for (const tag of languages) {
    const base = tag.toLowerCase().split("-")[0];
    if (isLang(base)) return base;
  }
  return "en";
}

// The question in this language, or in English when it has no translation.
export function questionText(question: QuestionMessage, lang: Lang): QuestionText {
  return (lang === "tr" && question.tr) || question;
}

export type LangState = { lang: Lang; t: Messages; setLang: (lang: Lang) => void };

export const LangContext = createContext<LangState>({ lang: "en", t: en, setLang: () => {} });

export function useLang(): LangState {
  return useContext(LangContext);
}
