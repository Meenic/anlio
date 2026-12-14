import football from "../../../../data/questions/football.json";
import games from "../../../../data/questions/games.json";
import general from "../../../../data/questions/general.json";
import geography from "../../../../data/questions/geography.json";
import history from "../../../../data/questions/history.json";
import screen from "../../../../data/questions/screen.json";
import tech from "../../../../data/questions/tech.json";
import type { CategoryId } from "../../../shared/games/trivia";

// One entry in data/questions/<category>.json.
export type BankQuestion = {
  id: string;
  // "normal" or "hard".
  level: string;
  en: BankText;
  // Missing until the question is translated; Turkish players then see the English.
  tr?: BankText;
};

export type BankText = { question: string; correct: string; wrong: string[] };

export const BANK: Record<Exclude<CategoryId, "any">, readonly BankQuestion[]> = {
  general,
  games,
  screen,
  football,
  geography,
  history,
  tech,
};

export function questionsIn(category: CategoryId): readonly BankQuestion[] {
  return category === "any" ? Object.values(BANK).flat() : BANK[category];
}
