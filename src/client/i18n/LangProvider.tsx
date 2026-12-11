import { type ReactNode, useEffect, useMemo, useState } from "react";
import { saveLang, savedLang } from "../storage";
import { type Lang, LangContext, MESSAGES, pickLang } from "./lang";

// The language picked in this browser, else the browser's own.
function startLang(): Lang {
  return savedLang() ?? pickLang(navigator.languages ?? [navigator.language]);
}

// Gives the app its language, and keeps <html lang> in step.
export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState(startLang);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const value = useMemo(
    () => ({
      lang,
      t: MESSAGES[lang],
      setLang(next: Lang) {
        saveLang(next);
        setLangState(next);
      },
    }),
    [lang],
  );

  return <LangContext value={value}>{children}</LangContext>;
}
