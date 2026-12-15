export const FLIGHT_MS = 220;
export const NATURAL_MS = 450;
export const FLIP_MS = 300;
export const DRAW_MS = 400;
export const RESULT_MS = 3_000;
// Leave room for the last Hit or Double.
export const FLIP_START = 200;

export function dealTiming(bettors: number) {
  const duration = bettors === 1 ? 1_300 : 1_500 + (bettors - 2) * 90;
  const gap = (duration - FLIGHT_MS - NATURAL_MS) / (2 * bettors + 1);
  return { duration, start: (index: number) => Math.round(index * gap) };
}

export function dealerTiming(cards: number) {
  const reveal = FLIP_START + FLIP_MS;
  const payout = reveal + (cards - 2) * DRAW_MS + 350;
  return { reveal, payout, duration: payout + RESULT_MS };
}
