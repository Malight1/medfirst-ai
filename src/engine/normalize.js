// Turn whatever the model returned into a safe, predictable shape.

const TIERS = ["emergency", "urgent", "self_care"];

const str = (v, max = 800) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const list = (v, n, max = 300) =>
  (Array.isArray(v) ? v : []).map((x) => str(x, max)).filter(Boolean).slice(0, n);

export function extractJson(text) {
  if (!text) throw new Error("empty");
  const cleaned = String(text).replace(/```(?:json)?/gi, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end <= start) throw new Error("no json");
  return JSON.parse(cleaned.slice(start, end + 1));
}

export function normalizeTurn(raw, { forceResult = false } = {}) {
  if (raw && raw.kind === "result" && TIERS.includes(raw.tier)) {
    const actions = list(raw.actions, 6);
    if (!actions.length) throw new Error("result without actions");
    return {
      kind: "result",
      tier: raw.tier,
      headline: str(raw.headline, 140) || "Here is your assessment",
      summary: str(raw.summary, 700),
      actions,
      watch_for: list(raw.watch_for, 5),
      ask_doctor_about: list(raw.ask_doctor_about, 3, 120),
      symptoms: list(raw.symptoms, 6, 40).map((s) => s.toLowerCase()),
    };
  }
  if (raw && raw.kind === "question" && str(raw.message) && !forceResult) {
    return { kind: "question", message: str(raw.message, 1200), replies: list(raw.replies, 3, 40) };
  }
  throw new Error("unusable reply");
}
