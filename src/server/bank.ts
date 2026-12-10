import football from "../../data/questions/football.json";
import games from "../../data/questions/games.json";
import general from "../../data/questions/general.json";
import screen from "../../data/questions/screen.json";
import type { CategoryId } from "../shared/protocol";

// One entry in data/questions/<category>.json.
export type BankQuestion = {
  id: string;
  // "normal" or "hard".
  level: string;
  en: { question: string; correct: string; wrong: string[] };
};

export const BANK: Record<Exclude<CategoryId, "any">, readonly BankQuestion[]> = {
  general,
  games,
  screen,
  football,
};

export function questionsIn(category: CategoryId): readonly BankQuestion[] {
  return category === "any" ? Object.values(BANK).flat() : BANK[category];
}
