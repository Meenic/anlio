import type { BlackjackSettings } from "../../../shared/games/blackjack";
import type { Messages } from "../../i18n/en";

// What everyone but the host sees: "10 rounds · 20 s each".
export function blackjackSummary({ rounds, timeLimit }: BlackjackSettings, t: Messages) {
  return t.blackjack.summary(rounds, timeLimit / 1000);
}
