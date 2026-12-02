// Best-effort protection for the serverless routes. State is per instance, so this slows abuse
// rather than stopping it. For hard limits add the platform firewall or a shared store.
const hits = new Map();

export function limited(req, { max = 40, windowMs = 10 * 60 * 1000 } = {}) {
  const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "unknown").split(",")[0].trim();
  const now = Date.now();
  const rec = (hits.get(ip) || []).filter((t) => now - t < windowMs);
  rec.push(now);
  hits.set(ip, rec);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k);
  return rec.length > max;
}
