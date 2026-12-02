// Vercel serverless function: POST /api/signin  { email }
// Sends a one-time sign-in link, but only to people listed as officers. The reply is always the same,
// so the route cannot be used to find out who is on the list.
import { limited } from "./_guard.js";
import { configured, getOfficer, sendMagicLink } from "./_store.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "method" });
  if (!configured()) return res.status(503).json({ error: "unavailable" });
  if (limited(req, { max: 10 })) return res.status(429).json({ error: "slow down" });

  const email = String((req.body || {}).email || "").trim().toLowerCase();
  if (!/^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/.test(email)) return res.status(400).json({ error: "bad email" });

  try {
    const officer = await getOfficer(email);
    if (officer) {
      const site = (process.env.SITE_URL || `https://${req.headers.host}`).replace(/\/$/, "");
      await sendMagicLink(email, `${site}/#dashboard`);
    }
  } catch { /* same reply either way */ }
  return res.status(200).json({ ok: true });
}
