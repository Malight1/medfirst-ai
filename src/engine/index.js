import { SYSTEM_PROMPT, BRIEFING_PROMPT, contextBlock, roundsNote } from "./prompt.js";
import { fallbackBriefing } from "../lib/outbreak.js";
import { extractJson, normalizeTurn } from "./normalize.js";
import { demoTurn } from "./demo.js";
import { detectRedFlag, redFlagResult } from "./redFlags.js";

const IS_SHARED_DEMO = import.meta.env.MODE === "artifact";
const FORCE_DEMO = typeof location !== "undefined" && new URLSearchParams(location.search).has("demo");

const MAX_USER_TURNS = 4;

// What the model sees: plain turns, no UI state.
const history = (messages) =>
  messages.map((m) => ({ role: m.role === "user" ? "user" : "assistant", content: m.text }));

async function viaApi({ ctx, messages, signal }) {
  const res = await fetch("/api/triage", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ctx, messages: history(messages) }),
    signal,
  });
  if (!res.ok) throw new Error(`service ${res.status}`);
  return res.json();
}

// Shared demo page: ask Claude through the host page, no keys involved.
let samplePromise;
async function getSample() {
  if (!samplePromise) samplePromise = window.claude?.use ? window.claude.use("sample") : Promise.resolve(null);
  return samplePromise;
}

async function viaSample({ ctx, messages, signal }) {
  const sample = await getSample();
  if (!sample) return null;
  const userTurns = messages.filter((m) => m.role === "user").length;
  const transcript = history(messages)
    .map((m) => `${m.role === "user" ? "PATIENT" : "MEDFIRST"}: ${m.content}`)
    .join("\n\n");
  const input = [
    SYSTEM_PROMPT,
    "",
    contextBlock(ctx),
    roundsNote(userTurns),
    "",
    "Conversation so far:",
    transcript,
    "",
    "Reply now with the single JSON object.",
  ].join("\n");
  const out = await sample(input, { signal, cache: false, modelTier: "default" });
  return extractJson(out.text);
}

export const engineMode = () => (FORCE_DEMO ? "demo" : IS_SHARED_DEMO ? "shared" : "live");

/**
 * Returns { kind: "question" | "result", ... }.
 * Throws on a service failure so the chat can offer a retry (never silently invents an answer).
 */
export async function runTurn({ ctx, messages, signal }) {
  const lastUser = [...messages].reverse().find((m) => m.role === "user");
  const flag = detectRedFlag(lastUser?.text);
  if (flag) return redFlagResult(flag);

  const userTurns = messages.filter((m) => m.role === "user").length;
  const forceResult = userTurns > MAX_USER_TURNS - 1;

  if (FORCE_DEMO) return demoTurn({ ctx, messages, signal });

  let raw;
  if (IS_SHARED_DEMO) {
    raw = await viaSample({ ctx, messages, signal });
    // No Claude access in this view (not signed in, consent declined): play the scripted walkthrough instead.
    if (raw === null) return demoTurn({ ctx, messages, signal });
  } else {
    raw = await viaApi({ ctx, messages, signal });
  }
  return normalizeTurn(raw, { forceResult });
}

// ---------- Situation reports for the dashboard ----------
/** Returns { text, by: "claude" | "template" }. Always resolves, so the dashboard never shows an error for this. */
export async function runBriefing(facts, signal) {
  const template = { text: fallbackBriefing(facts), by: "template" };
  if (FORCE_DEMO) return template;
  try {
    if (IS_SHARED_DEMO) {
      const sample = await getSample();
      if (!sample) return template;
      const out = await sample(`${BRIEFING_PROMPT}\n\nFacts:\n${JSON.stringify(facts)}`, { signal, cache: false, modelTier: "default" });
      const text = String(out.text || "").trim();
      return text ? { text, by: "claude" } : template;
    }
    const res = await fetch("/api/briefing", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ facts }), signal,
    });
    if (!res.ok) return template;
    const data = await res.json();
    return data.text ? { text: String(data.text), by: "claude" } : template;
  } catch (e) {
    if (e?.name === "AbortError") throw e;
    return template;
  }
}
