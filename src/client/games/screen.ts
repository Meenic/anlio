import type { ReactNode } from "react";
import type { Player } from "../../shared/protocol";

// What a game gives Room.tsx for one of its phases.
export type GameScreen = {
  // Names the screen, so the card fades its contents in when it changes.
  screen: string;
  soundKey?: string;
  title: string;
  body: ReactNode;
  // Points just scored, for the sidebar.
  points?: Record<string, number>;
  playerDetails?: (player: Player) => ReactNode;
};
