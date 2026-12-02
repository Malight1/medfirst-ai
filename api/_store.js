// Storage for anonymised check events, officer accounts and WhatsApp sessions.
// Uses Supabase over plain REST (no SDK). Without SUPABASE_URL and SUPABASE_SERVICE_KEY it falls back
// to in-memory storage so local development works, and the dashboard stays on demonstration data.

const cfg = () => ({ url: (process.env.SUPABASE_URL || "").replace(/\/$/, ""), key: process.env.SUPABASE_SERVICE_KEY || "" });
export const configured = () => { const c = cfg(); return !!(c.url && c.key); };

const mem = { events: [], sessions: new Map() };

async function rest(path, { method = "GET", body, headers = {} } = {}) {
  const { url, key } = cfg();
  const r = await fetch(`${url}/rest/v1/${path}`, {
    method,
    headers: { apikey: key, authorization: `Bearer ${key}`, "content-type": "application/json", ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  if (!r.ok) throw new Error(`store ${r.status}`);
  return r.status === 204 ? null : r.json().catch(() => null);
}

export async function insertEvent(row) {
  if (!configured()) { mem.events.push(row); return; }
  await rest("check_events", { method: "POST", body: row, headers: { prefer: "return=minimal" } });
}

export async function listEvents({ sinceDay, state }) {
  if (!configured()) return mem.events.filter((e) => e.day >= sinceDay && (!state || e.state === state));
  const q = `check_events?select=day,state,syn,tier,who,age,lang,src,symptoms&day=gte.${encodeURIComponent(sinceDay)}${state ? `&state=eq.${encodeURIComponent(state)}` : ""}&order=day.desc&limit=20000`;
  return (await rest(q)) || [];
}

/** Returns the signed-in person's email for a Supabase access token, or null. */
export async function verifyToken(token) {
  if (!configured() || !token) return null;
  const { url, key } = cfg();
  const r = await fetch(`${url}/auth/v1/user`, { headers: { apikey: key, authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(10000) });
  if (!r.ok) return null;
  const u = await r.json().catch(() => null);
  return u?.email ? String(u.email).toLowerCase() : null;
}

export async function getOfficer(email) {
  if (!configured() || !email) return null;
  const rows = await rest(`officers?select=role,state&email=eq.${encodeURIComponent(String(email).toLowerCase())}&limit=1`);
  return rows?.[0] || null;
}

export async function sendMagicLink(email, redirectTo) {
  const { url, key } = cfg();
  const r = await fetch(`${url}/auth/v1/otp?redirect_to=${encodeURIComponent(redirectTo)}`, {
    method: "POST",
    headers: { apikey: key, "content-type": "application/json" },
    body: JSON.stringify({ email, create_user: true }),
    signal: AbortSignal.timeout(10000),
  });
  return r.ok;
}

export async function getSession(id) {
  if (!configured()) return mem.sessions.get(id) || null;
  const rows = await rest(`wa_sessions?select=data&id=eq.${encodeURIComponent(id)}&limit=1`);
  return rows?.[0]?.data || null;
}

export async function putSession(id, data) {
  if (!configured()) { mem.sessions.set(id, data); return; }
  await rest("wa_sessions", { method: "POST", body: { id, data, updated_at: new Date().toISOString() }, headers: { prefer: "resolution=merge-duplicates,return=minimal" } });
}
