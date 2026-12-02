// Deterministic demonstration data: about 90 days of anonymised symptom checks, with several
// outbreak-shaped clusters planted so the detection logic has something real to find.
// Nothing here is real patient data.

import { STATES, STATE_BY_CODE, REGION_LANG } from "./geo.js";
import { SYN, AGE_BANDS } from "./syndromes.js";

export const DAY = 86400000;

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = (r, weights) => {
  const entries = Array.isArray(weights) ? weights : Object.entries(weights);
  const total = entries.reduce((s, [, w]) => s + w, 0);
  let x = r() * total;
  for (const [k, w] of entries) { if ((x -= w) <= 0) return k; }
  return entries[entries.length - 1][0];
};

const poisson = (r, lambda) => {
  if (lambda > 30) return Math.max(0, Math.round(lambda + Math.sqrt(lambda) * (r() + r() + r() + r() - 2) * 1.73));
  const L = Math.exp(-lambda); let k = 0, p = 1;
  do { k++; p *= r(); } while (p > L);
  return k - 1;
};

const BASE_MIX = { fever: 34, gi: 22, resp: 20, rash: 4, other: 20 };
const TIER_BY_SYN = {
  fever: { emergency: 5, urgent: 38, self_care: 57 },
  gi: { emergency: 5, urgent: 36, self_care: 59 },
  resp: { emergency: 8, urgent: 30, self_care: 62 },
  rash: { emergency: 16, urgent: 52, self_care: 32 },
  other: { emergency: 4, urgent: 18, self_care: 78 },
};

// Planted clusters: [state code, LGA, syndrome, started N days ago, events per day at the end of the run, extra symptom]
const OUTBREAKS = [
  ["LA", "Epe", "gi", 9, 9, "diarrhea"],
  ["OY", "Ibadan North", "fever", 12, 4.5, "joint pain"],
  ["KN", "Nasarawa", "rash", 8, 4.2, "stiff neck"],
  ["LA", "Alimosho", "resp", 10, 3.2, "cough"],
  ["RI", "Port Harcourt", "gi", 34, 4, "diarrhea"], // an earlier cluster that has already died down
];

export function generateEvents(now = Date.now(), days = 90, seed = 20261202) {
  const r = rng(seed);
  const events = [];
  const stateW = STATES.map((s) => [s.code, s.pop * s.adopt]);
  let id = 0;

  const add = (dayAgo, code, lga, syn, extra) => {
    const st = STATE_BY_CODE[code];
    const t = now - dayAgo * DAY - Math.floor(r() * DAY);
    const who = pick(r, { myself: 62, child: 24, other: 14 });
    const age = who === "child" ? pick(r, { "0 to 1 year": 12, "1 to 5 years": 46, "6 to 12 years": 30, "13 to 17 years": 12 })
      : pick(r, { "18 to 40 years": 55, "41 to 60 years": 31, "60+ years": 14 });
    const pool = SYN[syn].symptoms;
    const symptoms = [pool[Math.floor(r() * pool.length)]];
    if (r() < 0.7) { const s2 = pool[Math.floor(r() * pool.length)]; if (!symptoms.includes(s2)) symptoms.push(s2); }
    if (extra && !symptoms.includes(extra)) symptoms.push(extra);
    const surge = !!extra;
    const tierW = surge && syn === "rash" ? { emergency: 24, urgent: 56, self_care: 20 } : TIER_BY_SYN[syn];
    events.push({
      id: ++id, t, state: code, lga, syn, symptoms, who, age,
      tier: pick(r, tierW), lang: pick(r, REGION_LANG[st.region]), src: r() < 0.7 ? "web" : "whatsapp",
    });
  };

  // Background traffic. App use grows over the period and dips at weekends.
  for (let d = days - 1; d >= 0; d--) {
    const growth = 0.55 + 0.9 * ((days - d) / days);
    const weekday = new Date(now - d * DAY).getDay();
    const dow = weekday === 0 || weekday === 6 ? 0.82 : 1.05;
    const n = poisson(r, 118 * growth * dow);
    for (let i = 0; i < n; i++) {
      const code = pick(r, stateW);
      const st = STATE_BY_CODE[code];
      const lga = pick(r, st.lgas.map((name, i) => [name, 1 / Math.pow(i + 1, 0.8)]));
      add(d, code, lga, pick(r, BASE_MIX), null);
    }
  }

  // Planted clusters. Ramp up over their run, then (for the old one) fade out.
  for (const [code, lga, syn, started, peak, extra] of OUTBREAKS) {
    const length = code === "RI" ? 14 : started;
    for (let k = 0; k < length; k++) {
      const dayAgo = started - k - 1;
      if (dayAgo < 0) break;
      const ramp = code === "RI" ? Math.sin((k / length) * Math.PI) : 0.25 + 0.75 * (k / Math.max(1, length - 1));
      const n = poisson(r, peak * ramp);
      for (let i = 0; i < n; i++) add(dayAgo, code, lga, syn, extra);
    }
  }

  events.sort((a, b) => a.t - b.t);
  return events;
}

export const AGE_ORDER = AGE_BANDS;
