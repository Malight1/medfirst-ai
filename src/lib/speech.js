// Voice input (speech recognition) and read-aloud (speech synthesis), both from the browser.
// Support varies a lot by device and language: English works widely, Yoruba, Hausa and Igbo often
// do not. Every call is feature-checked and the interface hides what is not available.
import { useEffect, useState } from "react";

const SR = typeof window !== "undefined" ? window.SpeechRecognition || window.webkitSpeechRecognition : null;
const synth = typeof window !== "undefined" && "speechSynthesis" in window ? window.speechSynthesis : null;
const LOCALE = { English: "en-NG", Pidgin: "en-NG", Yoruba: "yo-NG", Hausa: "ha-NG", Igbo: "ig-NG" };

export const canListen = !!SR;

export function listen(lang, { onText, onEnd, onError }) {
  const rec = new SR();
  rec.lang = LOCALE[lang] || "en-NG";
  rec.interimResults = true;
  rec.continuous = false;
  rec.onresult = (e) => { let txt = ""; for (const r of e.results) txt += r[0].transcript; onText(txt.trim()); };
  rec.onerror = (e) => onError?.(e.error);
  rec.onend = () => onEnd?.();
  try { rec.start(); } catch { onError?.("start"); onEnd?.(); }
  return () => { try { rec.stop(); } catch { /* already stopped */ } };
}

const voiceFor = (lang) => {
  const prefix = (LOCALE[lang] || "en-NG").split("-")[0];
  return synth?.getVoices().find((v) => v.lang.toLowerCase().startsWith(prefix)) || null;
};

/** English and Pidgin read with any English voice. Other languages only when the device has a matching voice. */
export const canSpeakLang = (lang) => !!synth && (lang === "English" || lang === "Pidgin" || !!voiceFor(lang));

export function useCanSpeak(lang) {
  const [ok, setOk] = useState(() => canSpeakLang(lang));
  useEffect(() => {
    setOk(canSpeakLang(lang));
    if (!synth) return;
    const on = () => setOk(canSpeakLang(lang));
    synth.addEventListener?.("voiceschanged", on);
    return () => synth.removeEventListener?.("voiceschanged", on);
  }, [lang]);
  return ok;
}

export function speak(text, lang, onEnd) {
  if (!synth) return;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = LOCALE[lang] || "en-NG";
  const v = voiceFor(lang);
  if (v) u.voice = v;
  u.rate = 0.95;
  u.onend = () => onEnd?.();
  u.onerror = () => onEnd?.();
  synth.speak(u);
}

export const stopSpeaking = () => synth?.cancel();
