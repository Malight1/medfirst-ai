// The WhatsApp conversation as a small state machine, kept free of network code so it can be tested.
// step: lang -> who -> age -> state -> chat -> done
import { t, ageLabel, UI_LANGS } from "../i18n/strings.js";
import { STATES } from "../lib/geo.js";
import { AGE_BANDS } from "../lib/syndromes.js";
import { classify } from "../lib/store.js";
import { normalize } from "./redFlags.js";

const WHO = ["myself", "child", "other"];
const CHILD = AGE_BANDS.slice(0, 4), ADULT = AGE_BANDS.slice(4);
const EXPIRES_MS = 24 * 3600 * 1000;
const MAX_TEXT = 600;
const LANG_NAMES = { English: "English", Pidgin: "Pidgin", Yoruba: "Yorùbá", Hausa: "Hausa", Igbo: "Igbo" };

export const ageOptions = (who) => (who === "child" ? CHILD : who === "other" ? AGE_BANDS : ADULT);

const langMenu = (prefix = "") =>
  `${prefix}Welcome to MedFirst AI. Choose your language:\n${UI_LANGS.map((l, i) => `${i + 1}. ${LANG_NAMES[l]}`).join("\n")}\nReply with the number.\n\nFor an emergency, call 112.`;

const num = (text, max) => { const n = parseInt(String(text).trim(), 10); return n >= 1 && n <= max && /^\d+$/.test(String(text).trim()) ? n : null; };

export function matchState(text) {
  const q = normalize(text).replace(/\bstate\b/g, "").trim();
  if (!q) return null;
  if (/^(fct|abuja)/.test(q)) return "FC";
  const hit = STATES.find((s) => normalize(s.name).replace("fct ", "") === q) || STATES.find((s) => normalize(s.name).startsWith(q) && q.length >= 3);
  return hit ? hit.code : null;
}

export function formatResult(result, lang) {
  const icon = { emergency: "🚨", urgent: "⚠️", self_care: "✅" }[result.tier];
  const out = [`${icon} ${t(lang, `tier.${result.tier}`)}`, result.headline];
  if (result.summary) out.push("", result.summary);
  out.push("", `${t(lang, "res.what")}:`, ...result.actions.map((a, i) => `${i + 1}. ${a}`));
  if (result.ask_doctor_about?.length) out.push("", `${t(lang, "res.doctor")}: ${result.ask_doctor_about.join(", ")}`);
  if (result.watch_for?.length) out.push("", `${t(lang, "res.watch")}:`, ...result.watch_for.map((w) => `- ${w}`));
  if (result.tier === "emergency") out.push("", `*${t(lang, "res.call")}* (112)`);
  out.push("", t(lang, "res.fine"));
  return out.join("\n");
}

/**
 * session: previous session object or null. text: the user's message. deps.triage({ctx, messages}) -> turn.
 * Returns { session, replies: string[], event?: object }.
 */
export async function handleMessage(session, text, deps, now = Date.now()) {
  const raw = String(text || "").trim();
  const upper = raw.toUpperCase();
  const fresh = () => ({ step: "lang", lang: "English", messages: [], updated: now });

  if (upper === "STOP") {
    return { session: { ...fresh(), step: "lang" }, replies: [t(session?.lang || "English", "wa.stopped")] };
  }
  if (!session || now - (session.updated || 0) > EXPIRES_MS || ["HI", "HELLO", "HELLO!", "HI!", "NEW", "MENU", "START", "RESTART"].includes(upper)) {
    return { session: fresh(), replies: [langMenu()] };
  }

  const s = { ...session, updated: now, messages: [...(session.messages || [])] };
  const L = s.lang;

  if (s.step === "lang") {
    const n = num(raw, UI_LANGS.length);
    if (!n) return { session: s, replies: [langMenu("Please reply with a number from 1 to 5.\n\n")] };
    s.lang = UI_LANGS[n - 1]; s.step = "who";
    return { session: s, replies: [t(s.lang, "wa.who")] };
  }

  if (s.step === "who") {
    const n = num(raw, 3);
    if (!n) return { session: s, replies: [t(L, "wa.invalid"), t(L, "wa.who")] };
    s.who = WHO[n - 1]; s.step = "age";
    const list = ageOptions(s.who).map((a, i) => `${i + 1}. ${ageLabel(L, a)}`).join("\n");
    return { session: s, replies: [t(L, "wa.age", { list })] };
  }

  if (s.step === "age") {
    const opts = ageOptions(s.who);
    const n = num(raw, opts.length);
    if (!n) {
      const list = opts.map((a, i) => `${i + 1}. ${ageLabel(L, a)}`).join("\n");
      return { session: s, replies: [t(L, "wa.invalid"), t(L, "wa.age", { list })] };
    }
    s.age = opts[n - 1]; s.step = "state";
    return { session: s, replies: [t(L, "wa.state")] };
  }

  if (s.step === "state") {
    if (raw === "0") s.state = null;
    else {
      const code = matchState(raw);
      if (!code) return { session: s, replies: [t(L, "wa.invalid"), t(L, "wa.state")] };
      s.state = code;
    }
    s.step = "chat";
    return { session: s, replies: [t(L, "wa.symptoms")] };
  }

  if (s.step === "done") return { session: s, replies: [t(L, "wa.again")] };

  // chat
  const userText = raw.slice(0, MAX_TEXT);
  if (!userText) return { session: s, replies: [t(L, "wa.symptoms")] };
  s.messages.push({ role: "user", content: userText });
  try {
    const turn = await deps.triage({ ctx: { who: s.who, age: s.age, lang: s.lang }, messages: s.messages });
    if (turn.kind === "question") {
      s.messages.push({ role: "assistant", content: turn.message });
      const hint = turn.replies?.length ? `\n\n${t(L, "wa.replyHint", { opts: turn.replies.join(" / ") })}` : "";
      return { session: s, replies: [turn.message + hint] };
    }
    s.step = "done";
    const userAll = s.messages.filter((m) => m.role === "user").map((m) => m.content).join(" ");
    const event = s.state ? {
      state: s.state, syn: classify(turn.symptoms, userAll), tier: turn.tier, who: s.who, age: s.age, lang: s.lang, src: "whatsapp",
      symptoms: (turn.symptoms || []).filter((x) => /^[a-z][a-z ]{1,38}$/.test(x)).slice(0, 4),
    } : null;
    return { session: s, replies: [formatResult(turn, L), t(L, "wa.again")], event };
  } catch {
    s.messages.pop(); // let the person resend the same message
    return { session: s, replies: [t(L, "wa.trouble")] };
  }
}
