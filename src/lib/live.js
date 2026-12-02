// Where the dashboard gets its data: the server when officers are signed in, otherwise demonstration data.
const IS_SHARED = import.meta.env.MODE === "artifact";
const FORCE_DEMO = typeof location !== "undefined" && new URLSearchParams(location.search).has("demo");
const TOKEN = "mf_token";

export const liveAvailable = !IS_SHARED && !FORCE_DEMO;

export const getToken = () => { try { return sessionStorage.getItem(TOKEN); } catch { return null; } };
const setToken = (v) => { try { sessionStorage.setItem(TOKEN, v); } catch { /* blocked */ } };
export const signOut = () => { try { sessionStorage.removeItem(TOKEN); } catch { /* blocked */ } };

/** The sign-in email link returns here with #access_token=... Store it and tidy the address. */
export function captureTokenFromHash() {
  if (typeof location === "undefined" || !location.hash.includes("access_token=")) return false;
  const tok = new URLSearchParams(location.hash.slice(1)).get("access_token");
  if (!tok) return false;
  setToken(tok);
  history.replaceState(null, "", `${location.pathname}${location.search}#dashboard`);
  return true;
}

export async function loadDashboardData(signal) {
  if (!liveAvailable) return { mode: "demo" };
  let res;
  try {
    res = await fetch("/api/events?days=90", { headers: { authorization: `Bearer ${getToken() || ""}` }, signal });
  } catch (e) {
    if (e?.name === "AbortError") throw e;
    return { mode: "demo" };
  }
  if (res.status === 401) { signOut(); return { mode: "signin" }; }
  if (res.status === 403) return { mode: "noaccess" };
  if (!res.ok) return { mode: "demo" };
  const data = await res.json().catch(() => null);
  if (!data || !Array.isArray(data.events)) return { mode: "demo" };
  return { mode: "live", role: data.role, state: data.state, minCell: data.minCell, events: data.events };
}

export async function requestSignIn(email) {
  try {
    const r = await fetch("/api/signin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
    return r.ok;
  } catch { return false; }
}

/** Sends one finished check, anonymously. Fire and forget: the app never waits on it. */
export function postEvent(ev) {
  if (!liveAvailable) return;
  try {
    fetch("/api/events", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(ev), keepalive: true }).catch(() => {});
  } catch { /* ignore */ }
}
