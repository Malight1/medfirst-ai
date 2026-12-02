// Vercel serverless function: WhatsApp Cloud API webhook.
//   GET   Meta's one-time verification handshake
//   POST  incoming messages. The signature is checked, the message goes through the conversation
//         engine, and replies are sent back. Finished checks are stored anonymously.
// Needs WHATSAPP_VERIFY_TOKEN, WHATSAPP_APP_SECRET, WHATSAPP_TOKEN, WHATSAPP_PHONE_ID, WHATSAPP_HASH_SALT, ANTHROPIC_API_KEY.
import { handleMessage } from "../src/engine/whatsapp.js";
import { triageTurn } from "../src/engine/server.js";
import { verifySignature, hashPhone, sendText, readRaw } from "./_wa.js";
import { getSession, putSession, insertEvent } from "./_store.js";
import { limited } from "./_guard.js";

export const config = { api: { bodyParser: false } };

const MODEL = process.env.MEDFIRST_MODEL || "claude-sonnet-5-5";

export default async function handler(req, res) {
  if (req.method === "GET") {
    const q = req.query || {};
    if (q["hub.mode"] === "subscribe" && process.env.WHATSAPP_VERIFY_TOKEN && q["hub.verify_token"] === process.env.WHATSAPP_VERIFY_TOKEN) {
      return res.status(200).send(String(q["hub.challenge"] || ""));
    }
    return res.status(403).end();
  }
  if (req.method !== "POST") return res.status(405).end();

  const secret = process.env.WHATSAPP_APP_SECRET;
  if (!secret) return res.status(503).end();
  const raw = await readRaw(req);
  if (!verifySignature(raw, req.headers["x-hub-signature-256"], secret)) return res.status(401).end();
  if (limited(req, { max: 600 })) return res.status(429).end();

  let body;
  try { body = JSON.parse(raw); } catch { return res.status(400).end(); }

  const key = process.env.ANTHROPIC_API_KEY;
  const triage = ({ ctx, messages }) => triageTurn({ ctx, messages, key, model: MODEL });

  for (const entry of body.entry || []) {
    for (const change of entry.changes || []) {
      for (const m of change.value?.messages || []) {
        if (m.type !== "text" || !m.from) continue;
        try {
          const id = hashPhone(m.from, process.env.WHATSAPP_HASH_SALT);
          const prev = await getSession(id);
          if (prev?.lastMsgId === m.id) continue; // Meta retries; do not answer twice
          const out = await handleMessage(prev, m.text?.body, { triage });
          out.session.lastMsgId = m.id;
          await putSession(id, out.session);
          if (out.event) await insertEvent({ day: new Date().toISOString().slice(0, 10), ...out.event }).catch(() => {});
          for (const r of out.replies) await sendText(m.from, r);
        } catch { /* never fail the webhook: Meta would retry in a loop */ }
      }
    }
  }
  return res.status(200).json({ ok: true });
}
