import { describe, it, expect } from "vitest";
import { generateEvents, DAY } from "../src/lib/seed.js";
import { detectSignals, filterEvents, compare, dailyCounts, toCsv, lgaTable, fallbackBriefing, briefingFacts, THRESHOLDS } from "../src/lib/outbreak.js";
import { classify } from "../src/lib/store.js";
import { STATES } from "../src/lib/geo.js";

const now = Date.now();
const events = generateEvents(now);
const signals = detectSignals(events, now);
const find = (lga, syn) => signals.find((s) => s.lga === lga && s.syn === syn);

describe("seeded data", () => {
  it("is deterministic for a given moment", () => {
    expect(generateEvents(now).length).toBe(events.length);
  });
  it("covers every state and the FCT", () => {
    expect(STATES).toHaveLength(37);
    expect(new Set(events.map((e) => e.state)).size).toBe(37);
  });
  it("contains no personal fields", () => {
    const keys = new Set(events.flatMap((e) => Object.keys(e)));
    for (const k of ["name", "phone", "address", "email"]) expect(keys.has(k)).toBe(false);
  });
});

describe("signal detection", () => {
  it("finds the planted clusters", () => {
    expect(find("Epe", "gi")?.level).toBe("alert");
    expect(find("Ibadan North", "fever")?.level).toBe("alert");
    expect(find("Nasarawa", "rash")?.severity).toBe("critical");
  });
  it("does not flag the cluster that already died down", () => {
    expect(find("Port Harcourt", "gi")).toBeUndefined();
  });
  it("never flags the 'other' group", () => {
    expect(signals.some((s) => s.syn === "other")).toBe(false);
  });
  it("ranks the critical rash cluster above ordinary alerts", () => {
    expect(signals[0].severity).toBe("critical");
  });
  it("every signal meets its own threshold", () => {
    for (const s of signals) {
      const t = THRESHOLDS[s.level];
      expect(s.obs).toBeGreaterThanOrEqual(t.obs);
      expect(s.ratio).toBeGreaterThanOrEqual(t.ratio);
      expect(s.z).toBeGreaterThanOrEqual(t.z);
    }
  });
  it("ignores a couple of extra cases in a quiet area", () => {
    const e = (d, i) => ({ id: i, t: now - d * DAY - 1000, state: "KT", lga: "Daura", syn: "gi", symptoms: [], tier: "self_care", who: "myself", age: "18 to 40 years", lang: "English", src: "web" });
    const few = [...Array.from({ length: 4 }, (_, i) => e(i, i)), ...Array.from({ length: 3 }, (_, i) => e(10 + i, 10 + i))];
    expect(detectSignals(few, now)).toEqual([]);
  });
});

describe("filters and summaries", () => {
  it("filters by window, group, urgency and state", () => {
    const w = filterEvents(events, now, { days: 7, syn: "gi", tier: "emergency", state: "LA" });
    expect(w.every((e) => e.syn === "gi" && e.tier === "emergency" && e.state === "LA")).toBe(true);
  });
  it("buckets daily counts and the totals add up", () => {
    const days = dailyCounts(events, now, 30);
    expect(days).toHaveLength(30);
    expect(days.reduce((s, d) => s + d.total, 0)).toBe(filterEvents(events, now, { days: 30 }).length);
  });
  it("compares against the previous window", () => {
    const c = compare(events, now, 7);
    expect(c.cur).toBeGreaterThan(0);
    expect(c.prev).toBeGreaterThan(0);
  });
  it("ranks local areas inside a state", () => {
    const t = lgaTable(filterEvents(events, now, { days: 30 }), "LA");
    expect(t[0].n).toBeGreaterThanOrEqual(t[t.length - 1].n);
    expect(t.reduce((s, r) => s + r.share, 0)).toBeCloseTo(1, 5);
  });
  it("exports CSV with quoted fields", () => {
    const csv = toCsv(events.slice(0, 3));
    expect(csv.split("\n")).toHaveLength(4);
    expect(csv.split("\n")[0]).toContain("syndrome");
  });
  it("writes a fallback briefing that only uses given facts", () => {
    const text = fallbackBriefing(briefingFacts(events, now, 30, signals));
    expect(text).toContain("Epe, Lagos");
    expect(text).toMatch(/early warnings|not confirmed/);
  });
});

describe("classify", () => {
  it.each([
    [["diarrhea", "vomiting"], "gi"],
    [["cough"], "resp"],
    [["fever", "headache"], "fever"],
    [["rash", "fever"], "rash"],
    [["toothache"], "other"],
  ])("%j -> %s", (s, want) => expect(classify(s)).toBe(want));
});
