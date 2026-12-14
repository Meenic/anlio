import type { TriviaSettings } from "../../../shared/games/trivia";
import type { Messages } from "../../i18n/en";

// What everyone but the host sees: "10 questions · 15 s each · Any category".
export function triviaSummary({ count, timeLimit, category }: TriviaSettings, t: Messages) {
  return t.settings.summary(count, timeLimit / 1000, t.categories[category]);
}
