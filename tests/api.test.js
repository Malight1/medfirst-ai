import { describe, it, expect, beforeEach, afterEach } from "vitest";
import triage from "../api/triage.js";
import briefing from "../api/briefing.js";

const mk = () => ({ code: 0, body: null, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; } });
const req = (body, method = "POST") => ({ method, body, headers: { "x-forwarded-for": `t${Math.random()}` }, socket: {} });
const ctx = { who: "myself", age: "18 to 40 years", lang: "English" };
const U = (c) => ({ role: "user", content: c });
const A = (c) => ({ role: "assistant", content: c });
const model = (obj) => async () => ({ ok: true, json: async () => ({ content: [{ type: "text", text: "```json\n" + JSON.stringify(obj) + "\n```" }] }) });

let realFetch;
beforeEach(() => { realFetch = globalThis.fetch; process.env.ANTHROPIC_API_KEY = "test"; });
afterEach(() => { globalThis.fetch = realFetch; delete process.env.ANTHROPIC_API_KEY; });

describe("/api/triage", () => {
  it("returns a question", async () => {
    globalThis.fetch = model({ kind: "question", message: "1. How long?", replies: ["2 days"] });
    const r = mk(); await triage(req({ ctx, messages: [U("fever")] }), r);
    expect(r.code).toBe(200); expect(r.body.kind).toBe("question");
  });
  it("returns a normalized result", async () => {
    globalThis.fetch = model({ kind: "result", tier: "urgent", headline: "h", summary: "s", actions: ["a"], watch_for: [], symptoms: ["Fever"] });
    const r = mk(); await triage(req({ ctx, messages: [U("a"), A("q"), U("b")] }), r);
    expect(r.body.tier).toBe("urgent"); expect(r.body.symptoms).toEqual(["fever"]);
  });
  it("short-circuits a red flag without calling the model", async () => {
    globalThis.fetch = () => { throw new Error("model must not be called"); };
    const r = mk(); await triage(req({ ctx, messages: [U("she is vomiting blood")] }), r);
    expect(r.code).toBe(200); expect(r.body.tier).toBe("emergency"); expect(r.body.local).toBe(true);
  });
  it("validates input", async () => {
    let r = mk(); await triage(req({ ctx: { ...ctx, lang: "French" }, messages: [U("x")] }), r); expect(r.code).toBe(400);
    r = mk(); await triage(req({ ctx, messages: [A("x")] }), r); expect(r.code).toBe(400);
    r = mk(); await triage(req({ ctx, messages: Array.from({ length: 9 }, (_, i) => (i % 2 ? A("q") : U("u"))) }), r); expect(r.code).toBe(400);
    r = mk(); await triage(req({}, "GET"), r); expect(r.code).toBe(405);
  });
  it("fails closed on garbage, a forced-result question, or a missing key", async () => {
    globalThis.fetch = model({ kind: "result", tier: "bogus", actions: [] });
    let r = mk(); await triage(req({ ctx, messages: [U("a")] }), r); expect(r.code).toBe(502);
    globalThis.fetch = model({ kind: "question", message: "more?" });
    r = mk(); await triage(req({ ctx, messages: [U("0"), A("q"), U("1"), A("q"), U("2"), A("q"), U("3")] }), r); expect(r.code).toBe(502);
    delete process.env.ANTHROPIC_API_KEY;
    r = mk(); await triage(req({ ctx, messages: [U("a")] }), r); expect(r.code).toBe(503);
  });
  it("rate limits one address", async () => {
    globalThis.fetch = model({ kind: "question", message: "q" });
    const same = { method: "POST", body: { ctx, messages: [U("fever")] }, headers: { "x-forwarded-for": "9.9.9.9" }, socket: {} };
    let last;
    for (let i = 0; i < 45; i++) { last = mk(); await triage(same, last); }
    expect(last.code).toBe(429);
  });
});

describe("/api/briefing", () => {
  const facts = { windowDays: 30, checks: 4700, emergencyShare: 6, signals: [{ place: "Epe, Lagos", syndrome: "Stomach", level: "alert", severity: "high", observed7d: 53, expected7d: 7.5, timesUsual: 7.1, emergencies7d: 3, confidence: "High", suggestedAction: "Test water" }] };
  it("writes a report from clean facts", async () => {
    globalThis.fetch = async () => ({ ok: true, json: async () => ({ content: [{ type: "text", text: "Report text" }] }) });
    const r = mk(); await briefing(req({ facts }), r);
    expect(r.code).toBe(200); expect(r.body.text).toBe("Report text");
  });
  it("rejects malformed facts", async () => {
    const r = mk(); await briefing(req({ facts: { checks: "lots" } }), r);
    expect(r.code).toBe(400);
  });
});
