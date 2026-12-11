import type { ReactNode } from "react";
import { LangButton } from "./LangButton";
import { MuteButton } from "./MuteButton";

type Props = {
  title: string;
  // Below md, above the title.
  strip?: ReactNode;
  // From md, beside the card.
  sidebar?: ReactNode;
  // Names what the card shows; a new one fades the contents in again.
  screen?: string;
  // The language button beside the mute button.
  langButton?: boolean;
  children: ReactNode;
};

// The page: a title on the background above one white card, 420 px wide at most.
export function Card({ title, strip, sidebar, screen, langButton, children }: Props) {
  return (
    <div
      className={`${strip ? "max-md:pt-4" : ""} px-4 pt-[8vh] pb-8 md:flex md:justify-center md:gap-6`}
    >
      <div className="mx-auto w-full max-w-97 md:mx-0">
        {strip && <div className="mb-3 md:hidden">{strip}</div>}
        {/* The title stays clear of the buttons, and is centred from md. */}
        <div className="relative mb-6">
          <h1
            className={`${langButton ? "pr-36 md:pl-36" : "pr-12 md:pl-12"} text-center text-4xl font-bold text-white`}
          >
            {title}
          </h1>
          <div className="absolute -top-0.5 right-0 flex">
            {langButton && <LangButton />}
            <MuteButton />
          </div>
        </div>
        <main className="rounded-3xl bg-white p-6">
          <div key={screen} className="motion-safe:animate-enter">
            {children}
          </div>
        </main>
      </div>
      {/* mt-16 lines it up with the card. */}
      {sidebar && (
        <aside className="hidden w-72 shrink-0 self-start rounded-3xl bg-white p-4 md:mt-16 md:block">
          {sidebar}
        </aside>
      )}
    </div>
  );
}
