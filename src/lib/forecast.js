// Short-range projection of a daily count series: damped-trend exponential smoothing (Holt).
// It extends the recent level and slope, flattening the slope over time so one noisy week never
// produces a runaway number. The band is an approximate 80% range from past one-step errors.
// Weekly cycles are ignored, so treat it as "where the trend points", not a prediction of cases.

export function forecast(series, horizon = 7) {
  const y = series.slice(-28);
  const n = y.length;
  if (n < 7) return null;
  const alpha = 0.45, beta = 0.15, phi = 0.9;
  let level = y.slice(0, 3).reduce((a, b) => a + b, 0) / 3;
  let trend = 0;
  let sq = 0;
  for (let i = 1; i < n; i++) {
    const pred = level + phi * trend;
    const err = y[i] - pred;
    sq += err * err;
    const nl = alpha * y[i] + (1 - alpha) * pred;
    trend = beta * (nl - level) + (1 - beta) * phi * trend;
    level = nl;
  }
  const sd = Math.sqrt(sq / (n - 1));
  const mean = [], lo = [], hi = [];
  let damp = 0;
  for (let h = 1; h <= horizon; h++) {
    damp += Math.pow(phi, h);
    const m = Math.max(0, level + trend * damp);
    const band = 1.28 * sd * Math.sqrt(1 + 0.3 * (h - 1));
    mean.push(m);
    lo.push(Math.max(0, m - band));
    hi.push(m + band);
  }
  return { mean, lo, hi, total: mean.reduce((a, b) => a + b, 0) };
}
