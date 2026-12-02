// Vercel serverless function: POST /api/briefing
// Turns the dashboard's numeric facts into a short situation report. Needs ANTHROPIC_API_KEY.
import { BRIEFING_PROMPT } from "../src/engine/prompt.js";
import { limited } from "./_guard.js";

const MODEL = process.env.MEDFIRST_MODEL || "claude-sonnet-5-5";

const num = (v) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const txt = (v, n = 160) => (typeof v === "string" ? v.slice(0, n) : "");

function cleanFacts(f) {
  if (!f || num(f.checks) === null || !Array.isArray(f.signals)) return null;
  return {
    windowDays: num(f.windowDays), checks: num(f.checks), emergencyShare: num(f.emergencyShare),
    signals: f.signals.slice(0, 5).map((s) => ({
      place: txt(s.place, 80), syndrome: txt(s.syndrome, 60), level: txt(s.level, 10), severity: txt(s.severity, 10),
      observed7d: num(s.observed7d), expected7d: num(s.expected7d), timesUsual: num(s.timesUsual),
      emergencies7d: num(s.emergencies7d), confidence: txt(s.confidence, 10), suggestedAction: txt(s.suggestedAction, 240),
    })),
  };
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "method" });
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return res.status(503).json({ error: "unavailable" });
  if (limited(req, { max: 20 })) return res.status(429).json({ error: "slow down" });

  const facts = cleanFacts((req.body || {}).facts);
  if (!facts) return res.status(400).json({ error: "bad facts" });

  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model: MODEL, max_tokens: 700, system: BRIEFING_PROMPT,
        messages: [{ role: "user", content: `Facts:\n${JSON.stringify(facts)}` }],
      }),
      signal: AbortSignal.timeout(25000),
    });
    if (!r.ok) return res.status(502).json({ error: "upstream" });
    const data = await r.json();
    const text = (data.content || []).filter((b) => b.type === "text").map((b) => b.text).join("").trim();
    if (!text) return res.status(502).json({ error: "empty" });
    return res.status(200).json({ text });
  } catch {
    return res.status(502).json({ error: "upstream" });
  }
}
