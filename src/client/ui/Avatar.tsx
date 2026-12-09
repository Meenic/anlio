import { CheckIcon } from "./icons";

// Indexed by Player.colour.
const FILLS = ["bg-pop", "bg-sun", "bg-mint", "bg-sky"];
const OUTLINES = [
  "border-2 border-pop text-pop",
  "border-2 border-sun text-sun",
  "border-2 border-mint text-mint",
  "border-2 border-sky text-sky",
];

type Props = {
  name: string;
  colour: number;
  small?: boolean;
  // Outline only, for a player who is away.
  hollow?: boolean;
  self?: boolean;
  answered?: boolean;
};

// A player's initial on their colour, hidden from screen readers.
// `hollow`, `self` and `answered` are styled for the night background.
export function Avatar({ name, colour, small, hollow, self, answered }: Props) {
  const look = hollow ? OUTLINES[colour] : `${FILLS[colour]} text-ink`;
  return (
    <span
      aria-hidden="true"
      className={`${look} ${small ? "size-8 text-sm" : "size-10"} ${self ? "ring-2 ring-white ring-offset-2 ring-offset-night" : ""} relative grid shrink-0 place-items-center rounded-full font-bold`}
    >
      {name.slice(0, 1).toUpperCase()}
      {answered && (
        <span className="absolute -right-1 -bottom-1 grid size-4 place-items-center rounded-full bg-mint-edge text-white ring-2 ring-night motion-safe:animate-grow">
          <CheckIcon size="size-3" />
        </span>
      )}
    </span>
  );
}
