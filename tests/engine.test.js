import { describe, it, expect } from "vitest";
import { detectRedFlag, redFlagResult } from "../src/engine/redFlags.js";
import { extractJson, normalizeTurn } from "../src/engine/normalize.js";

describe("red flags", () => {
  it.each([
    "my mama chest dey pain her and she dey sweat",
    "he cannot breathe properly",
    "she is unconscious and not responding",
    "my child is having a seizure",
    "blood dey comot from her nose and e no dey stop",
    "I want to end my life",
    "face drooping and slurred speech",
    "she is pregnant and bleeding",
    "snake bite on his leg",
  ])("flags: %s", (t) => expect(detectRedFlag(t)).not.toBeNull());

  it.each([
    "I have a mild headache and a runny nose",
    "fever for two days and body pain",
    "my stomach is paining me after eating",
    "cough since yesterday",
    "",
  ])("does not flag: %s", (t) => expect(detectRedFlag(t)).toBeNull());

  it("gives an emergency result with actions", () => {
    const r = redFlagResult("chest");
    expect(r.tier).toBe("emergency");
    expect(r.actions.length).toBeGreaterThan(2);
    expect(r.actions.join(" ")).toMatch(/112/);
  });
});

describe("model output handling", () => {
  it("extracts JSON from code fences and chatter", () => {
    expect(extractJson('Sure!\n```json\n{"kind":"question","message":"hi"}\n```')).toEqual({ kind: "question", message: "hi" });
  });
  it("throws when there is no JSON", () => {
    expect(() => extractJson("no braces here")).toThrow();
  });
  it("normalizes a valid result and trims lists", () => {
    const t = normalizeTurn({ kind: "result", tier: "urgent", headline: "See a doctor", summary: "x", actions: ["a", "b", "", 5], watch_for: ["w"], symptoms: ["Fever"] });
    expect(t.actions).toEqual(["a", "b"]);
    expect(t.symptoms).toEqual(["fever"]);
    expect(t.ask_doctor_about).toEqual([]);
  });
  it("rejects an unknown tier and a result with no actions", () => {
    expect(() => normalizeTurn({ kind: "result", tier: "bogus", actions: ["a"] })).toThrow();
    expect(() => normalizeTurn({ kind: "result", tier: "urgent", actions: [] })).toThrow();
  });
  it("rejects a question when a result is forced", () => {
    expect(() => normalizeTurn({ kind: "question", message: "more?" }, { forceResult: true })).toThrow();
    expect(normalizeTurn({ kind: "question", message: "more?", replies: ["a", "b", "c", "d"] }).replies).toHaveLength(3);
  });
});
