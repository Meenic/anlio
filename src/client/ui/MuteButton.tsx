import { useState } from "react";
import { useLang } from "../i18n/lang";
import { isMuted, playSound, setMuted } from "../sound";
import { SoundOffIcon, SoundOnIcon } from "./icons";

// Turns sounds off or on for this browser; turning them on plays a click.
export function MuteButton() {
  const [muted, setMutedState] = useState(isMuted);
  const { t } = useLang();

  function toggle() {
    setMuted(!muted);
    setMutedState(!muted);
    if (muted) playSound("lockIn");
  }

  return (
    <button
      type="button"
      aria-label={t.mute}
      aria-pressed={muted}
      onClick={toggle}
      className="grid size-11 cursor-pointer place-items-center rounded-full text-white tap-highlight-none"
    >
      {muted ? <SoundOffIcon /> : <SoundOnIcon />}
    </button>
  );
}
