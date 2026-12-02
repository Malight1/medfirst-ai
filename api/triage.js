// Vercel serverless function: POST /api/triage
// Needs ANTHROPIC_API_KEY in the project's environment variables.
import { triageTurn, MAX_TURNS } from "../src/engine/server.js";
import { limited } from "./_guard.js";

const MODEL = process.env.MEDFIRST_MODEL || "claude-sonnet-5-5";
const WHO = new Set(["myself", "child", "other"]);
const LANGS = new Set(["English", "Pidgin", "Yoruba", "Hausa", "Igbo"]);
const AGES = new Set(["0 to 1 year", "1 to 5 years", "6 to 12 years", "13 to 17 years", "18 to 40 years", "41 to 60 years", "60+ years"]);

const bad = (res, code, msg) => res.status(code).json({ error: msg });

export default async function handler(req, res) {
  if (req.method !== "POST") return bad(res, 405, "method");
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return bad(res, 503, "unavailable");
  if (limited(req)) return bad(res, 429, "slow down");

  const { ctx, messages } = req.body || {};
  if (!ctx || !WHO.has(ctx.who) || !LANGS.has(ctx.lang) || !AGES.has(ctx.age)) return bad(res, 400, "bad context");
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > MAX_TURNS * 2) return bad(res, 400, "bad messages");

  const clean = messages.map((m) => ({
    role: m && m.role === "assistant" ? "assistant" : "user",
    content: String((m && m.content) || "").slice(0, 1200),
  }));
  if (clean[0].role !== "user" || clean[clean.length - 1].role !== "user") return bad(res, 400, "bad order");

  try {
    const turn = await triageTurn({ ctx: { who: ctx.who, lang: ctx.lang, age: ctx.age }, messages: clean, key, model: MODEL });
    return res.status(200).json(turn);
  } catch {
    return bad(res, 502, "upstream");
  }
}
