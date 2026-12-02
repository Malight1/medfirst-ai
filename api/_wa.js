import { createHmac, timingSafeEqual } from "node:crypto";

export function verifySignature(raw, header, secret) {
  if (!secret || !header || !header.startsWith("sha256=")) return false;
  const want = createHmac("sha256", secret).update(raw).digest();
  let got;
  try { got = Buffer.from(header.slice(7), "hex"); } catch { return false; }
  return got.length === want.length && timingSafeEqual(got, want);
}

// The phone number is only used to reply. What is stored is a salted hash.
export const hashPhone = (phone, salt) => createHmac("sha256", salt || "dev-salt").update(String(phone)).digest("hex");

export async function sendText(to, body) {
  const id = process.env.WHATSAPP_PHONE_ID, token = process.env.WHATSAPP_TOKEN;
  if (!id || !token) throw new Error("whatsapp not configured");
  const r = await fetch(`https://graph.facebook.com/v21.0/${id}/messages`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", to, type: "text", text: { body: String(body).slice(0, 4000) } }),
    signal: AbortSignal.timeout(15000),
  });
  if (!r.ok) throw new Error(`send ${r.status}`);
}

export async function readRaw(req) {
  if (typeof req.rawBody === "string") return req.rawBody;
  if (Buffer.isBuffer(req.rawBody)) return req.rawBody.toString("utf8");
  const chunks = [];
  for await (const c of req) chunks.push(Buffer.from(c));
  return Buffer.concat(chunks).toString("utf8");
}
