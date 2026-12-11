import { LANG_NAMES, useLang } from "../i18n/lang";
import { GlobeIcon } from "./icons";

// Switches the interface to the other language, named in its own words.
export function LangButton() {
  const { lang, setLang } = useLang();
  const other = lang === "en" ? "tr" : "en";
  return (
    <button
      type="button"
      lang={other}
      onClick={() => setLang(other)}
      className="flex h-11 cursor-pointer items-center gap-1.5 rounded-full px-3 font-semibold text-white tap-highlight-none"
    >
      <GlobeIcon size="size-5" />
      {LANG_NAMES[other]}
    </button>
  );
}
