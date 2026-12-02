import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { Readable } from "node:stream";
import { createHmac } from "node:crypto";
import events, { validateEvent } from "../api/events.js";
import signin from "../api/signin.js";
import whatsapp from "../api/whatsapp.js";
import { suppressSmall } from "../src/lib/suppress.js";
import { verifySignature, hashPhone } from "../api/_wa.js";
import { handleMessage, matchState, formatResult } from "../src/engine/whatsapp.js";

const mk = () => ({ code: 0, body: null, sent: null, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; }, end() { return this; }, send(s) { this.sent = s; return this; } });
const ip = () => `ip${Math.random()}`;
const good = { state: "LA", syn: "gi", tier: "urgent", who: "child", age: "1 to 5 years", lang: "Pidgin", src: "web", symptoms: ["fever", "vomiting"] };

let realFetch;
const ENV = ["SUPABASE_URL", "SUPABASE_SERVICE_KEY", "ANTHROPIC_API_KEY", "WHATSAPP_APP_SECRET", "WHATSAPP_VERIFY_TOKEN", "WHATSAPP_TOKEN", "WHATSAPP_PHONE_ID"];
beforeEach(() => { realFetch = globalThis.fetch; });
afterEach(() => { globalThis.fetch = realFetch; ENV.forEach((k) => delete process.env[k]); });

describe("event validation", () => {
  it("accepts a clean event and keeps only coarse fields", () => {
    const r = validateEvent({ ...good, name: "Ada", phone: "0803" });
    expect(r.state).toBe("LA");
    expect(r).not.toHaveProperty("name");
    expect(r).not.toHaveProperty("phone");
    expect(r.day).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
  it.each([
    { ...good, state: "XX" }, { ...good, syn: "flu" }, { ...good, tier: "meh" }, { ...good, lang: "French" }, { ...good, age: "40" }, { ...good, src: "sms" }, null,
  ])("rejects %j", (b) => expect(validateEvent(b)).toBeNull());
  it("drops symptoms that look like free text or identifiers", () => {
    const r = validateEvent({ ...good, symptoms: ["fever", "call 0803 123 4567", "<script>", "a"] });
    expect(r.symptoms).toEqual(["fever"]);
  });
});

describe("small-number suppression", () => {
  it("removes (day, state) groups below k", () => {
    const rows = [
      ...Array.from({ length: 3 }, () => ({ day: "2026-12-01", state: "LA" })),
      ...Array.from({ length: 2 }, () => ({ day: "2026-12-01", state: "KN" })),
      { day: "2026-12-02", state: "LA" },
    ];
    const out = suppressSmall(rows, 3);
    expect(out).toHaveLength(3);
    expect(out.every((r) => r.state === "LA" && r.day === "2026-12-01")).toBe(true);
  });
});

describe("/api/events", () => {
  it("ingests an event", async () => {
    const res = mk();
    await events({ method: "POST", body: good, headers: { "x-forwarded-for": ip() }, socket: {}, query: {} }, res);
    expect(res.code).toBe(204);
  });
  it("rejects a bad event", async () => {
    const res = mk();
    await events({ method: "POST", body: { ...good, state: "ZZ" }, headers: { "x-forwarded-for": ip() }, socket: {}, query: {} }, res);
    expect(res.code).toBe(400);
  });

  const supabase = (officer, rows = []) => async (url) => {
    const u = String(url);
    const json = (b, ok = true) => ({ ok, status: ok ? 200 : 401, json: async () => b });
    if (u.includes("/auth/v1/user")) return officer === "badtoken" ? json({}, false) : json({ email: "o@gov.ng" });
    if (u.includes("/rest/v1/officers")) return json(officer && officer !== "badtoken" ? [officer] : []);
    if (u.includes("/rest/v1/check_events")) { globalThis.__lastQuery = u; return json(rows); }
    return json({}, false);
  };
  const getReq = (token) => ({ method: "GET", headers: { authorization: token ? `Bearer ${token}` : "", "x-forwarded-for": ip() }, socket: {}, query: { days: "30" } });
  const day = new Date().toISOString().slice(0, 10);
  const rows = (state, n) => Array.from({ length: n }, () => ({ day, state, syn: "gi", tier: "urgent", who: "myself", age: "18 to 40 years", lang: "English", src: "web", symptoms: ["fever"] }));

  it("is unavailable until a database is configured", async () => {
    const res = mk(); await events(getReq("t"), res); expect(res.code).toBe(503);
  });
  it("requires sign-in, then an officer record", async () => {
    process.env.SUPABASE_URL = "https://x.supabase.co"; process.env.SUPABASE_SERVICE_KEY = "k";
    let res = mk(); await events(getReq(""), res); expect(res.code).toBe(401);
    globalThis.fetch = supabase("badtoken"); res = mk(); await events(getReq("bad"), res); expect(res.code).toBe(401);
    globalThis.fetch = supabase(null); res = mk(); await events(getReq("ok"), res); expect(res.code).toBe(403);
  });
  it("scopes a state officer to their state and hides small groups", async () => {
    process.env.SUPABASE_URL = "https://x.supabase.co"; process.env.SUPABASE_SERVICE_KEY = "k";
    globalThis.fetch = supabase({ role: "state", state: "LA" }, [...rows("LA", 5), ...rows("LA", 0)]);
    const res = mk(); await events(getReq("ok"), res);
    expect(res.code).toBe(200);
    expect(res.body.role).toBe("state");
    expect(res.body.events).toHaveLength(5);
    expect(globalThis.__lastQuery).toContain("state=eq.LA");
    expect(res.body.events[0].lga).toBeNull();
  });
  it("drops a group of two for a national officer", async () => {
    process.env.SUPABASE_URL = "https://x.supabase.co"; process.env.SUPABASE_SERVICE_KEY = "k";
    globalThis.fetch = supabase({ role: "national" }, [...rows("LA", 4), ...rows("KN", 2)]);
    const res = mk(); await events(getReq("ok"), res);
    expect(res.body.events.map((e) => e.state)).toEqual(["LA", "LA", "LA", "LA"]);
  });
});

describe("/api/signin", () => {
  it("answers the same whether or not the email is an officer", async () => {
    process.env.SUPABASE_URL = "https://x.supabase.co"; process.env.SUPABASE_SERVICE_KEY = "k";
    const sent = [];
    globalThis.fetch = async (url, opts) => {
      const u = String(url);
      if (u.includes("/auth/v1/otp")) { sent.push(JSON.parse(opts.body).email); return { ok: true, json: async () => ({}) }; }
      if (u.includes("/rest/v1/officers")) return { ok: true, status: 200, json: async () => (u.includes("known%40gov.ng") ? [{ role: "national" }] : []) };
      return { ok: false, status: 500, json: async () => ({}) };
    };
    const call = async (email) => { const res = mk(); await signin({ method: "POST", body: { email }, headers: { "x-forwarded-for": ip(), host: "h.test" }, socket: {} }, res); return res; };
    const a = await call("known@gov.ng"), b = await call("stranger@example.com");
    expect(a.code).toBe(200); expect(b.code).toBe(200);
    expect(a.body).toEqual(b.body);
    expect(sent).toEqual(["known@gov.ng"]);
    expect((await call("not-an-email")).code).toBe(400);
  });
});

describe("WhatsApp conversation", () => {
  const triage = (turns) => { let i = 0; return async () => turns[Math.min(i++, turns.length - 1)]; };
  const result = { kind: "result", tier: "urgent", headline: "See a doctor within 24 hours", summary: "Because.", actions: ["Go to clinic", "Drink fluids"], watch_for: ["Cannot drink"], ask_doctor_about: ["Malaria"], symptoms: ["fever", "vomiting"] };

  it("walks through setup in the chosen language", async () => {
    let s = null, out;
    out = await handleMessage(s, "hi", {}); s = out.session; expect(out.replies[0]).toContain("Choose your language");
    out = await handleMessage(s, "2", {}); s = out.session; expect(s.lang).toBe("Pidgin"); expect(out.replies[0]).toContain("Who need help");
    out = await handleMessage(s, "2", {}); s = out.session; expect(s.who).toBe("child"); expect(out.replies[0]).toContain("1. 0 to 1 year");
    out = await handleMessage(s, "9", {}); expect(out.replies[0]).toContain("Abeg reply");
    out = await handleMessage(s, "2", {}); s = out.session; expect(s.age).toBe("1 to 5 years");
    out = await handleMessage(s, "Lagos", {}); s = out.session; expect(s.state).toBe("LA"); expect(s.step).toBe("chat");
  });
  it("matches states by name, FCT and abbreviations", () => {
    expect(matchState("lagos")).toBe("LA");
    expect(matchState("Abuja")).toBe("FC");
    expect(matchState("FCT")).toBe("FC");
    expect(matchState("Akwa Ibom")).toBe("AK");
    expect(matchState("xyz")).toBeNull();
  });
  it("asks follow-ups then returns a result and an anonymous event", async () => {
    let s = { step: "chat", lang: "English", who: "child", age: "1 to 5 years", state: "LA", messages: [], updated: Date.now() };
    const deps = { triage: triage([{ kind: "question", message: "How long?", replies: ["2 days"] }, result]) };
    let out = await handleMessage(s, "my child is hot and vomiting", deps); s = out.session;
    expect(out.replies[0]).toContain("How long?"); expect(out.replies[0]).toContain("2 days"); expect(out.event).toBeUndefined();
    out = await handleMessage(s, "two days", deps);
    expect(out.replies[0]).toContain("URGENT"); expect(out.replies[0]).toContain("Go to clinic");
    expect(out.session.step).toBe("done");
    expect(out.event).toMatchObject({ state: "LA", tier: "urgent", src: "whatsapp", syn: "gi" });
    expect(out.event).not.toHaveProperty("phone");
  });
  it("sends no event when the person skipped the state", async () => {
    const s = { step: "chat", lang: "English", who: "myself", age: "18 to 40 years", state: null, messages: [], updated: Date.now() };
    const out = await handleMessage(s, "fever", { triage: triage([result]) });
    expect(out.event).toBeNull();
  });
  it("lets the person resend after a failure, and STOP clears the session", async () => {
    const s = { step: "chat", lang: "English", who: "myself", age: "18 to 40 years", state: null, messages: [], updated: Date.now() };
    let out = await handleMessage(s, "fever", { triage: async () => { throw new Error("down"); } });
    expect(out.replies[0]).toContain("could not get an answer");
    expect(out.session.messages).toHaveLength(0);
    out = await handleMessage(s, "stop", {});
    expect(out.session.step).toBe("lang"); expect(out.session.messages).toHaveLength(0);
  });
  it("restarts an expired session", async () => {
    const old = { step: "chat", lang: "English", messages: [], updated: Date.now() - 25 * 3600 * 1000 };
    expect((await handleMessage(old, "fever", {})).replies[0]).toContain("Choose your language");
  });
  it("formats emergencies with a call-112 line", () => {
    expect(formatResult({ ...result, tier: "emergency" }, "English")).toContain("112");
  });
});

describe("WhatsApp webhook", () => {
  const secret = "appsecret";
  const post = (payload, { sign = true } = {}) => {
    const raw = JSON.stringify(payload);
    const sig = "sha256=" + createHmac("sha256", secret).update(raw).digest("hex");
    const req = Readable.from([Buffer.from(raw)]);
    req.method = "POST"; req.query = {}; req.socket = {};
    req.headers = { "x-hub-signature-256": sign ? sig : "sha256=00", "x-forwarded-for": ip() };
    return req;
  };
  const inbound = (from, id, body) => ({ entry: [{ changes: [{ value: { messages: [{ from, id, type: "text", text: { body } }] } }] }] });

  it("verifies the Meta handshake", async () => {
    process.env.WHATSAPP_VERIFY_TOKEN = "tok";
    let res = mk(); await whatsapp({ method: "GET", query: { "hub.mode": "subscribe", "hub.verify_token": "tok", "hub.challenge": "123" } }, res);
    expect(res.code).toBe(200); expect(res.sent).toBe("123");
    res = mk(); await whatsapp({ method: "GET", query: { "hub.mode": "subscribe", "hub.verify_token": "nope", "hub.challenge": "1" } }, res);
    expect(res.code).toBe(403);
  });
  it("rejects a bad signature", async () => {
    process.env.WHATSAPP_APP_SECRET = secret;
    const res = mk(); await whatsapp(post(inbound("2348000000001", "m1", "hi"), { sign: false }), res);
    expect(res.code).toBe(401);
  });
  it("replies to a message, and ignores a retried message id", async () => {
    Object.assign(process.env, { WHATSAPP_APP_SECRET: secret, WHATSAPP_TOKEN: "t", WHATSAPP_PHONE_ID: "99", ANTHROPIC_API_KEY: "k" });
    const sends = [];
    globalThis.fetch = async (url, opts) => { if (String(url).includes("graph.facebook.com")) sends.push(JSON.parse(opts.body)); return { ok: true, json: async () => ({}) }; };
    const phone = "2348000000002";
    let res = mk(); await whatsapp(post(inbound(phone, "a1", "hi")), res);
    expect(res.code).toBe(200);
    expect(sends).toHaveLength(1);
    expect(sends[0].to).toBe(phone);
    expect(sends[0].text.body).toContain("Choose your language");
    res = mk(); await whatsapp(post(inbound(phone, "a1", "hi")), res); // same id again
    expect(sends).toHaveLength(1);
    res = mk(); await whatsapp(post(inbound(phone, "a2", "1")), res);
    expect(sends).toHaveLength(2);
    expect(sends[1].text.body).toContain("Who needs help");
  });
  it("hashes phone numbers and checks signatures in constant form", () => {
    expect(hashPhone("2348000000003", "s")).toMatch(/^[0-9a-f]{64}$/);
    expect(hashPhone("2348000000003", "s")).not.toContain("2348000000003");
    expect(verifySignature("x", "sha256=zz", "s")).toBe(false);
    expect(verifySignature("x", undefined, "s")).toBe(false);
  });
});
