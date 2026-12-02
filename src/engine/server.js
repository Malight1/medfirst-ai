// Server-side triage turn, shared by the website route and the WhatsApp bot.
import { SYSTEM_PROMPT, contextBlock, roundsNote } from "./prompt.js";
import { extractJson, normalizeTurn } from "./normalize.js";
import { detectRedFlag, redFlagResult } from "./redFlags.js";

export const MAX_TURNS = 4;

/** messages: [{ role: "user" | "assistant", content }], ending on a user message. */
export async function triageTurn({ ctx, messages, key, model = "claude-sonnet-5-5", fetchImpl }) {
  const doFetch = fetchImpl || globalThis.fetch;
  const flag = detectRedFlag(messages[messages.length - 1].content);
  if (flag) return redFlagResult(flag);

  const userTurns = messages.filter((m) => m.role === "user").length;
  const system = [SYSTEM_PROMPT, "", contextBlock(ctx), roundsNote(userTurns)].join("\n");
  const r = await doFetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({ model, max_tokens: 900, system, messages }),
    signal: AbortSignal.timeout(25000),
  });
  if (!r.ok) throw new Error("upstream");
  const data = await r.json();
  const text = (data.content || []).filter((b) => b.type === "text").map((b) => b.text).join("");
  return normalizeTurn(extractJson(text), { forceResult: userTurns >= MAX_TURNS });
}
