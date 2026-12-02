import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { t as translate, ageLabel, UI_LANGS } from "./strings.js";

const KEY = "mf_ui_lang";
const Ctx = createContext(null);

export const storedLang = () => {
  try { const v = localStorage.getItem(KEY); return UI_LANGS.includes(v) ? v : null; } catch { return null; }
};

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(() => storedLang() || "English");
  const setLang = useCallback((l) => {
    if (!UI_LANGS.includes(l)) return;
    setLangState(l);
    try { localStorage.setItem(KEY, l); } catch { /* storage blocked */ }
    document.documentElement.lang = { English: "en", Pidgin: "pcm", Yoruba: "yo", Hausa: "ha", Igbo: "ig" }[l];
  }, []);
  const value = useMemo(() => ({
    lang, setLang,
    t: (key, vars) => translate(lang, key, vars),
    age: (v) => ageLabel(lang, v),
  }), [lang, setLang]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useI18n = () => useContext(Ctx);
