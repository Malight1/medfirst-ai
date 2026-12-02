// Analysis for the surveillance dashboard. Pure functions over an array of anonymised check events:
// { id, t, state, lga, syn, symptoms[], who, age, tier, lang, src }

import { DAY } from "./seed.js";
import { STATE_BY_CODE } from "./geo.js";
import { SYN, SYNDROMES, TIER_LABEL } from "./syndromes.js";

export const dayAgo = (t, now) => Math.floor((now - t) / DAY);

export function filterEvents(events, now, { days = 30, offset = 0, syn = "all", tier = "all", state = "all" } = {}) {
  return events.filter((e) => {
    const d = dayAgo(e.t, now);
    return d >= offset && d < offset + days
      && (syn === "all" || e.syn === syn)
      && (tier === "all" || e.tier === tier)
      && (state === "all" || e.state === state);
  });
}

/** Daily totals, oldest first. Each bucket is a rolling 24 hours ending now. */
export function dailyCounts(events, now, days, offset = 0) {
  const out = Array.from({ length: days }, (_, i) => {
    const d = offset + days - 1 - i;
    return { d, date: new Date(now - d * DAY), total: 0, by: Object.fromEntries(SYNDROMES.map((s) => [s.id, 0])) };
  });
  for (const e of events) {
    const d = dayAgo(e.t, now) - offset;
    if (d < 0 || d >= days) continue;
    const b = out[days - 1 - d];
    b.total++;
    b.by[e.syn]++;
  }
  return out;
}

export function countBy(events, key, order) {
  const m = new Map();
  for (const e of events) {
    const k = typeof key === "function" ? key(e) : e[key];
    m.set(k, (m.get(k) || 0) + 1);
  }
  const rows = [...m.entries()].map(([k, n]) => ({ k, n }));
  if (order) rows.sort((a, b) => order.indexOf(a.k) - order.indexOf(b.k));
  else rows.sort((a, b) => b.n - a.n);
  return rows;
}

export function topSymptoms(events, n = 8) {
  const m = new Map();
  for (const e of events) for (const s of e.symptoms) m.set(s, (m.get(s) || 0) + 1);
  return [...m.entries()].map(([k, c]) => ({ k, n: c })).sort((a, b) => b.n - a.n).slice(0, n);
}

/** Current window against the window of the same length just before it. */
export function compare(events, now, days, filters = {}) {
  const offset = filters.offset || 0;
  const all = filterEvents(events, now, { ...filters, days: days * 2, offset });
  const cur = all.filter((e) => dayAgo(e.t, now) < offset + days).length;
  const prev = all.length - cur;
  return { cur, prev, delta: prev ? (cur - prev) / prev : null };
}

// ---------------------------------------------------------------------------------------------
// Signal detection.
// For every area and syndrome we compare the last 7 days with the usual week, taken from the 28
// days before that. The gap is scored with a Poisson-style z score, z = (observed - expected) /
// sqrt(expected + 1). A signal needs a big enough ratio, a big enough z AND enough cases, so a
// couple of extra cases in a quiet area never raises an alert.
// ---------------------------------------------------------------------------------------------
export const THRESHOLDS = {
  alert: { obs: 12, ratio: 2.0, z: 4.0 },
  watch: { obs: 10, ratio: 1.8, z: 3.5 },
};

function score(counts) {
  let obs = 0, base = 0;
  for (let d = 0; d < 7; d++) obs += counts[d] || 0;
  for (let d = 7; d < 35; d++) base += counts[d] || 0;
  const exp = Math.max(1, base / 4);
  return { obs, exp, ratio: obs / exp, z: (obs - exp) / Math.sqrt(exp + 1) };
}

function level({ obs, ratio, z }) {
  const a = THRESHOLDS.alert, w = THRESHOLDS.watch;
  if (obs >= a.obs && ratio >= a.ratio && z >= a.z) return "alert";
  if (obs >= w.obs && ratio >= w.ratio && z >= w.z) return "watch";
  return null;
}

function buildBuckets(events, now, asOf = 0) {
  const buckets = new Map(); // key -> { state, lga, syn, counts[35], emergencies }
  const touch = (key, e, lga, d) => {
    let b = buckets.get(key);
    if (!b) { b = { state: e.state, lga, syn: e.syn, counts: new Array(35).fill(0), emergencies: 0 }; buckets.set(key, b); }
    b.counts[d]++;
    if (d < 7 && e.tier === "emergency") b.emergencies++;
  };
  for (const e of events) {
    if (e.syn === "other") continue;
    const d = dayAgo(e.t, now) - asOf;
    if (d < 0 || d >= 35) continue;
    if (e.lga) touch(`${e.state}|${e.lga}|${e.syn}`, e, e.lga, d);
    touch(`${e.state}||${e.syn}`, e, null, d);
  }
  return buckets;
}

function signalsFrom(buckets) {
  const found = [];
  for (const [key, b] of buckets) {
    const s = score(b.counts);
    const lv = level(s);
    if (!lv) continue;
    found.push({ key, ...b, ...s, level: lv });
  }
  // If an area-level signal exists, the state-level duplicate adds nothing.
  const lgaKeys = new Set(found.filter((f) => f.lga).map((f) => `${f.state}|${f.syn}`));
  return found
    .filter((f) => f.lga || !lgaKeys.has(`${f.state}|${f.syn}`))
    .map((f) => {
      const st = STATE_BY_CODE[f.state];
      const sy = SYN[f.syn];
      const critical = f.level === "alert" && sy.weight >= 1.5;
      return {
        id: f.key,
        state: f.state, stateName: st.name, lga: f.lga, place: f.lga ? `${f.lga}, ${st.name}` : st.name,
        syn: f.syn, synLabel: sy.label,
        level: f.level,
        severity: critical ? "critical" : f.level === "alert" ? "high" : "medium",
        obs: f.obs, exp: Math.round(f.exp * 10) / 10, ratio: f.ratio, z: f.z,
        emergencies: f.emergencies,
        series: f.counts.slice(0, 21).reverse(), // oldest first, 21 days
        confidence: f.z >= 7 && f.obs >= 20 ? "High" : f.z >= 4 ? "Medium" : "Low",
        priority: f.z * sy.weight * (f.level === "alert" ? 1.4 : 1),
        action: sy.action,
      };
    })
    .sort((a, b) => b.priority - a.priority);
}

export function detectSignals(events, now) {
  return signalsFrom(buildBuckets(events, now, 0));
}

/**
 * Clusters that were flagged one to four weeks ago and are now back near normal.
 * Each is the strongest version of that signal seen in the look-back, with how long ago it peaked.
 */
export function detectResolved(events, now, current = detectSignals(events, now)) {
  const live = new Set(current.map((s) => s.id));
  const nowB = buildBuckets(events, now, 0);
  const best = new Map();
  for (const asOf of [7, 14, 21, 28]) {
    for (const s of signalsFrom(buildBuckets(events, now, asOf))) {
      if (live.has(s.id) || s.level !== "alert") continue;
      const b = nowB.get(s.id);
      const cur = b ? score(b.counts) : { obs: 0, exp: 1, ratio: 0 };
      if (cur.ratio >= 1.5 || cur.obs > s.obs * 0.5) continue;
      const prev = best.get(s.id);
      if (!prev || s.priority > prev.priority) {
        best.set(s.id, { ...s, peakedAgo: asOf, peakObs: s.obs, nowObs: cur.obs, series: b ? b.counts.slice(0, 35).reverse() : s.series });
      }
    }
  }
  return [...best.values()].sort((a, b) => b.priority - a.priority);
}

export function stateLevels(signals) {
  const rank = { watch: 1, alert: 2 };
  const m = {};
  for (const s of signals) if (!m[s.state] || rank[s.level] > rank[m[s.state]]) m[s.state] = s.level;
  return m;
}

export function stateCounts(events) {
  const m = {};
  for (const e of events) m[e.state] = (m[e.state] || 0) + 1;
  return m;
}

export function lgaTable(events, code) {
  const rows = countBy(events.filter((e) => e.state === code), "lga");
  const total = rows.reduce((s, r) => s + r.n, 0) || 1;
  return rows.map((r) => ({ ...r, share: r.n / total }));
}

// ---------------------------------------------------------------------------------------------
// Reporting
// ---------------------------------------------------------------------------------------------
export const fmtNum = (n) => Math.round(n).toLocaleString("en-NG");
export const fmtPct = (x, digits = 0) => `${(x * 100).toFixed(digits)}%`;
export const fmtDelta = (d) => (d === null ? "new" : `${d >= 0 ? "+" : "−"}${Math.abs(Math.round(d * 100))}%`);
export const fmtDate = (d) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });

/** The facts a briefing is written from. Small, numeric and free of personal data. */
export function briefingFacts(events, now, days, signals, offset = 0) {
  const win = filterEvents(events, now, { days, offset });
  const emergencies = win.filter((e) => e.tier === "emergency").length;
  return {
    windowDays: days,
    checks: win.length,
    emergencyShare: win.length ? Math.round((emergencies / win.length) * 100) : 0,
    signals: signals.slice(0, 5).map((s) => ({
      place: s.place, syndrome: s.synLabel, level: s.level, severity: s.severity,
      observed7d: s.obs, expected7d: s.exp, timesUsual: Math.round(s.ratio * 10) / 10,
      emergencies7d: s.emergencies, confidence: s.confidence, suggestedAction: s.action,
    })),
  };
}

export function fallbackBriefing(facts) {
  const lines = [`Situation report, last ${facts.windowDays} days`, "",
    `MedFirst AI received ${fmtNum(facts.checks)} symptom checks. ${facts.emergencyShare}% were emergencies.`, ""];
  if (!facts.signals.length) lines.push("No unusual clusters were detected. Routine monitoring continues.");
  else {
    lines.push(`${facts.signals.length} area${facts.signals.length > 1 ? "s" : ""} need attention:`);
    facts.signals.forEach((s, i) => {
      lines.push("", `${i + 1}. ${s.place}: ${s.syndrome} (${s.level.toUpperCase()}, ${s.severity})`,
        `   ${s.observed7d} cases in 7 days against about ${s.expected7d} usually (${s.timesUsual} times the usual level). Confidence: ${s.confidence}.`);
      if (s.suggestedAction) lines.push(`   Suggested next step: ${s.suggestedAction}`);
    });
  }
  lines.push("", "Source: anonymised symptom checks. Signals are early warnings to investigate, not confirmed outbreaks.");
  return lines.join("\n");
}

const CSV_COLS = ["id", "time", "state", "lga", "syndrome", "symptoms", "urgency", "patient", "age", "language", "source"];
const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
export function toCsv(events) {
  const rows = events.map((e) => [e.id, new Date(e.t).toISOString(), STATE_BY_CODE[e.state]?.name, e.lga, SYN[e.syn]?.label, e.symptoms.join("; "), TIER_LABEL[e.tier], e.who, e.age, e.lang, e.src]);
  return [CSV_COLS.join(","), ...rows.map((r) => r.map(q).join(","))].join("\n");
}
