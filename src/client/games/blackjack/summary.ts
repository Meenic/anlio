import type { BlackjackSettings } from "../../../shared/games/blackjack";
import type { Messages } from "../../i18n/en";

// What everyone but the host sees.
export function blackjackSummary({ rounds, timeLimit }: BlackjackSettings, t: Messages) {
  return t.blackjack.summary(rounds, timeLimit / 1000);
}
