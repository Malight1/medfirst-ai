import { describe, it, expect } from "vitest";
import { forecast } from "../src/lib/forecast.js";
import { generateEvents } from "../src/lib/seed.js";
import { detectSignals, detectResolved, filterEvents, dailyCounts, compare } from "../src/lib/outbreak.js";

describe("forecast", () => {
  it("needs at least a week of data", () => {
    expect(forecast([1, 2, 3])).toBeNull();
  });
  it("is flat for a flat series", () => {
    const f = forecast(Array(21).fill(10));
    for (const v of f.mean) expect(v).toBeCloseTo(10, 0);
  });
  it("keeps climbing for a rising series, but slows down", () => {
    const f = forecast(Array.from({ length: 21 }, (_, i) => 5 + i * 2));
    expect(f.mean[6]).toBeGreaterThan(f.mean[0]);
    expect(f.mean[0]).toBeGreaterThan(40);
    const early = f.mean[1] - f.mean[0], late = f.mean[6] - f.mean[5];
    expect(late).toBeLessThan(early);
  });
  it("never goes negative and the band surrounds the line", () => {
    const f = forecast([9, 8, 7, 6, 5, 4, 3, 2, 1, 0, 0, 0, 0, 0, 0]);
    f.mean.forEach((m, i) => { expect(m).toBeGreaterThanOrEqual(0); expect(f.lo[i]).toBeLessThanOrEqual(m); expect(f.hi[i]).toBeGreaterThanOrEqual(m); expect(f.lo[i]).toBeGreaterThanOrEqual(0); });
  });
});

const now = Date.now();
const events = generateEvents(now);

describe("resolved clusters", () => {
  const resolved = detectResolved(events, now);
  it("finds the earlier Port Harcourt cluster", () => {
    const r = resolved.find((x) => x.lga === "Port Harcourt" && x.syn === "gi");
    expect(r).toBeDefined();
    expect(r.peakedAgo).toBeGreaterThanOrEqual(7);
    expect(r.nowObs).toBeLessThan(r.peakObs / 2);
  });
  it("never lists a cluster that is still active", () => {
    const live = new Set(detectSignals(events, now).map((s) => s.id));
    expect(resolved.some((r) => live.has(r.id))).toBe(false);
  });
});

describe("date windows", () => {
  it("an offset window ends before today and does not overlap the latest days", () => {
    const old = filterEvents(events, now, { days: 7, offset: 14 });
    const recent = filterEvents(events, now, { days: 7, offset: 0 });
    expect(old.length).toBeGreaterThan(0);
    expect(old.some((e) => recent.includes(e))).toBe(false);
  });
  it("daily buckets honour the offset and sum to the window", () => {
    const d = dailyCounts(events, now, 10, 5);
    expect(d).toHaveLength(10);
    expect(d.reduce((s, x) => s + x.total, 0)).toBe(filterEvents(events, now, { days: 10, offset: 5 }).length);
  });
  it("compares an offset window with the one before it", () => {
    const c = compare(events, now, 7, { offset: 7 });
    expect(c.cur).toBe(filterEvents(events, now, { days: 7, offset: 7 }).length);
    expect(c.prev).toBe(filterEvents(events, now, { days: 7, offset: 14 }).length);
  });
});
