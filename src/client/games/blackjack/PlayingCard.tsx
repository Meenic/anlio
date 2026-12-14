import type { Card } from "../../../shared/games/blackjack";
import { useLang } from "../../i18n/lang";

const SUITS = { S: "♠", H: "♥", D: "♦", C: "♣" };

type Props = {
  // None for a face-down card.
  card?: Card;
  small?: boolean;
};

// A card's rank over its suit; hearts and diamonds in red.
export function PlayingCard({ card, small }: Props) {
  const { t } = useLang();
  const size = small ? "h-10 w-7 text-sm" : "h-16 w-12 text-xl";
  const look = `${size} grid shrink-0 content-center justify-items-center rounded-lg border-2 font-bold leading-none motion-safe:animate-pop`;
  if (!card) {
    return (
      <span className={`${look} border-white bg-sky`}>
        <span className="sr-only">{t.blackjack.hidden}</span>
      </span>
    );
  }
  const rank = card.slice(0, -1);
  const suit = card.slice(-1) as keyof typeof SUITS;
  const red = suit === "H" || suit === "D";
  return (
    <span className={`${look} border-mist bg-white ${red ? "text-danger" : "text-ink"}`}>
      <span>{rank}</span>
      <span>{SUITS[suit]}</span>
    </span>
  );
}

type CardsProps = { cards: readonly Card[]; small?: boolean; hidden?: boolean };

// A hand's cards in a row; `hidden` adds a face-down card after them.
export function Cards({ cards, small, hidden }: CardsProps) {
  return (
    <span className={`flex flex-wrap ${small ? "gap-1" : "gap-1.5"}`}>
      {cards.map((card, i) => (
        <PlayingCard key={i} card={card} small={small} />
      ))}
      {hidden && <PlayingCard small={small} />}
    </span>
  );
}
