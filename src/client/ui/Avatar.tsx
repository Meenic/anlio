import type { ChatText } from "../chat";
import { useLang } from "../i18n/lang";
import { ChatIcon, CheckIcon } from "./icons";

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
  // Smaller still, for the pickers on an answer tile.
  tiny?: boolean;
  // Outline only, for a player who is away.
  hollow?: boolean;
  self?: boolean;
  answered?: boolean;
  // A chat emoji shown in place of the initial.
  emoji?: ChatText;
  // A chat badge on this player's own avatar until they first chat.
  hint?: boolean;
};

// A player's initial on their colour, hidden from screen readers.
// `hollow`, `self` and `answered` are styled for the night background.
export function Avatar({ name, colour, small, tiny, hollow, self, answered, emoji, hint }: Props) {
  const look = hollow ? OUTLINES[colour] : `${FILLS[colour]} text-ink`;
  let size = "size-10";
  if (small) size = "size-8 text-sm";
  if (tiny) size = "size-6 text-xs";
  // In Turkish, i becomes İ.
  const { lang } = useLang();
  return (
    <span
      aria-hidden="true"
      className={`${look} ${size} ${self ? "ring-2 ring-white ring-offset-2 ring-offset-night" : ""} relative grid shrink-0 place-items-center rounded-full font-bold`}
    >
      {emoji ? (
        <span
          key={emoji.key}
          className={`${small ? "text-lg" : "text-2xl"} motion-safe:animate-pop`}
        >
          {emoji.text}
        </span>
      ) : (
        name.slice(0, 1).toLocaleUpperCase(lang)
      )}
      {hint && (
        <span className="absolute -top-1 -right-1 grid size-4.5 place-items-center rounded-full bg-sun text-ink">
          <ChatIcon size="size-3" />
        </span>
      )}
      {answered && (
        <span className="absolute -right-1 -bottom-1 grid size-4 place-items-center rounded-full bg-mint-edge text-white ring-2 ring-night motion-safe:animate-grow">
          <CheckIcon size="size-3" />
        </span>
      )}
    </span>
  );
}
