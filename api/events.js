// Vercel serverless function: /api/events
//   POST  anonymous ingest of one finished check (public, rate limited, strictly validated)
//   GET   anonymised events for the dashboard (health officers only, scoped by role)
import { STATES } from "../src/lib/geo.js";
import { SYNDROMES, AGE_BANDS, LANGS } from "../src/lib/syndromes.js";
import { suppressSmall } from "../src/lib/suppress.js";
import { limited } from "./_guard.js";
import { configured, insertEvent, listEvents, verifyToken, getOfficer } from "./_store.js";

const MIN_CELL = Number(process.env.MIN_CELL || 3);
const STATE_SET = new Set(STATES.map((s) => s.code));
const SYN_SET = new Set(SYNDROMES.map((s) => s.id));
const TIERS = new Set(["emergency", "urgent", "self_care"]);
const WHO = new Set(["myself", "child", "other"]);
const AGES = new Set(AGE_BANDS);
const LANG_SET = new Set(LANGS);
const SRC = new Set(["web", "whatsapp"]);

export function validateEvent(b) {
  if (!b || typeof b !== "object") return null;
  if (!STATE_SET.has(b.state) || !SYN_SET.has(b.syn) || !TIERS.has(b.tier) || !WHO.has(b.who)
    || !AGES.has(b.age) || !LANG_SET.has(b.lang) || !SRC.has(b.src)) return null;
  const symptoms = (Array.isArray(b.symptoms) ? b.symptoms : [])
    .filter((s) => typeof s === "string" && /^[a-z][a-z ]{1,38}$/.test(s)).slice(0, 4);
  // Time is coarsened to the day, in UTC. No identifiers are accepted or stored.
  return { day: new Date().toISOString().slice(0, 10), state: b.state, syn: b.syn, tier: b.tier, who: b.who, age: b.age, lang: b.lang, src: b.src, symptoms };
}

export default async function handler(req, res) {
  if (req.method === "POST") {
    if (limited(req, { max: 60 })) return res.status(429).json({ error: "slow down" });
    const row = validateEvent(req.body);
    if (!row) return res.status(400).json({ error: "bad event" });
    try { await insertEvent(row); return res.status(204).end(); } catch { return res.status(503).json({ error: "unavailable" }); }
  }

  if (req.method !== "GET") return res.status(405).json({ error: "method" });
  if (!configured()) return res.status(503).json({ error: "unavailable" });
  if (limited(req, { max: 120 })) return res.status(429).json({ error: "slow down" });

  const token = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  let email;
  try { email = await verifyToken(token); } catch { return res.status(503).json({ error: "unavailable" }); }
  if (!email) return res.status(401).json({ error: "sign in" });

  let officer;
  try { officer = await getOfficer(email); } catch { return res.status(503).json({ error: "unavailable" }); }
  if (!officer || !["national", "state"].includes(officer.role) || (officer.role === "state" && !STATE_SET.has(officer.state))) {
    return res.status(403).json({ error: "no access" });
  }

  const days = Math.min(90, Math.max(1, Number(req.query?.days) || 90));
  const sinceDay = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
  try {
    const rows = await listEvents({ sinceDay, state: officer.role === "state" ? officer.state : null });
    const events = suppressSmall(rows, MIN_CELL).map((r, i) => ({
      id: i + 1, t: Date.parse(`${r.day}T12:00:00Z`), state: r.state, lga: null, syn: r.syn,
      symptoms: r.symptoms || [], tier: r.tier, who: r.who, age: r.age, lang: r.lang, src: r.src,
    }));
    return res.status(200).json({ role: officer.role, state: officer.role === "state" ? officer.state : null, minCell: MIN_CELL, events });
  } catch {
    return res.status(503).json({ error: "unavailable" });
  }
}
