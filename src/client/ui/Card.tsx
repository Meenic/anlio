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

// The title and white card stay mounted throughout a game.
export function Card({ title, strip, sidebar, screen, langButton, children }: Props) {
  const table = screen === "blackjack";
  return (
    <div
      className={`${table ? "px-3 py-3 md:px-5 md:py-[4dvh]" : `${strip ? "max-md:pt-4" : ""} px-4 pt-[8vh] pb-8`} md:flex md:justify-center md:gap-6`}
    >
      <div className={`${table ? "max-w-132 min-w-0" : "max-w-97"} mx-auto w-full md:mx-0`}>
        {strip && <div className={table ? "mb-1.5 md:hidden" : "mb-3 md:hidden"}>{strip}</div>}
        {/* The title stays clear of the buttons, and is centred from md. */}
        <div className={table ? "relative mb-2 md:mb-4" : "relative mb-6"}>
          <h1
            className={`${table ? "px-11 text-2xl leading-10 md:text-3xl md:leading-10" : langButton ? "pr-36 text-4xl md:pl-36" : "pr-12 text-4xl md:pl-12"} text-center font-bold text-white`}
          >
            {title}
          </h1>
          <div className="absolute -top-0.5 right-0 flex">
            {langButton && <LangButton />}
            <MuteButton />
          </div>
        </div>
        <main className={`${table ? "p-3.5 md:p-5" : "p-6"} rounded-3xl bg-white`}>
          <div key={screen} className="motion-safe:animate-enter">
            {children}
          </div>
        </main>
      </div>
      {/* mt-16 lines it up with the card. */}
      {sidebar && (
        <aside
          className={`${table ? "relative mt-14 w-72 lg:w-84" : "mt-16 w-72"} hidden shrink-0 self-start rounded-3xl bg-white p-4 md:block`}
        >
          {sidebar}
        </aside>
      )}
    </div>
  );
}
