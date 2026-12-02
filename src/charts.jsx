import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { STATES, GRID } from "./lib/geo.js";
import { SYNDROMES } from "./lib/syndromes.js";
import { fmtDate, fmtNum } from "./lib/outbreak.js";

// ---------- helpers ----------
export function useWidth() {
  const ref = useRef(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setW(el.clientWidth);
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

const STEPS = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000];
// Pick a clean tick step so the axis never shows values like 62.5.
function niceScale(v) {
  const step = STEPS.find((st) => Math.ceil(Math.max(v, 1) / st) <= 5) || 10000;
  const top = Math.max(2, Math.ceil(Math.max(v, 1) / step)) * step;
  return { step, top, ticks: Array.from({ length: top / step + 1 }, (_, i) => i * step) };
}

const topRounded = (x, y, w, h, r) => {
  r = Math.min(r, w / 2, h);
  return `M${x},${y + h} L${x},${y + r} Q${x},${y} ${x + r},${y} L${x + w - r},${y} Q${x + w},${y} ${x + w},${y + r} L${x + w},${y + h} Z`;
};

// A tooltip that follows the pointer inside a relatively positioned wrapper.
export function useTip() {
  const [tip, setTip] = useState(null);
  const show = (e, content, host) => {
    const r = host.getBoundingClientRect();
    setTip({ x: e.clientX - r.left, y: e.clientY - r.top, content });
  };
  return [tip, show, () => setTip(null)];
}

export function Tip({ tip, width }) {
  if (!tip) return null;
  const flip = tip.x > width * 0.6;
  const below = tip.y < 170; // not enough room above the pointer
  return (
    <div className="tip" style={{ left: tip.x, top: below ? tip.y + 18 : Math.max(4, tip.y - 12), transform: `translate(${flip ? "calc(-100% - 14px)" : "14px"}, ${below ? "0" : "-100%"})` }} role="status">
      {tip.content}
    </div>
  );
}

// ---------- Sparkline ----------
export function Spark({ data, color = "var(--brand)", w = 96, h = 28, baseline, label }) {
  if (!data?.length) return null;
  const max = Math.max(1, ...data, baseline || 0);
  const x = (i) => 3 + (i * (w - 6)) / Math.max(1, data.length - 1);
  const y = (v) => h - 4 - (v / max) * (h - 8);
  const pts = data.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const last = data.length - 1;
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label || "Trend"} style={{ display: "block", overflow: "visible" }}>
      {baseline != null && <line x1="0" x2={w} y1={y(baseline)} y2={y(baseline)} stroke="var(--line)" strokeWidth="1" />}
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={x(last)} cy={y(data[last])} r="4" fill={color} stroke="#fff" strokeWidth="2" />
    </svg>
  );
}

// ---------- Epidemic curve: stacked daily columns + 7-day average (+ optional projection) ----------
const DAYMS = 86400000;
export function EpiCurve({ days, forecast, height = 280 }) {
  const [host, W] = useWidth();
  const [tip, show, hide] = useTip();
  const [hover, setHover] = useState(null);
  const m = { l: 40, r: 10, t: 14, b: 28 };
  const w = Math.max(280, W);
  const iw = w - m.l - m.r, ih = height - m.t - m.b;
  const n = days.length;
  const h = forecast ? forecast.mean.length : 0;
  const N = n + h;
  const band = iw / N;
  const barW = Math.min(24, Math.max(2, band - (band > 5 ? 2 : 1)));
  const peak = Math.max(1, ...days.map((d) => d.total), ...(forecast ? forecast.hi : []));
  const { top: max, ticks } = niceScale(peak);
  const y = (v) => m.t + ih - (v / max) * ih;
  const cx = (i) => m.l + band * i + band / 2;
  const avg = days.map((_, i) => {
    const s = days.slice(Math.max(0, i - 6), i + 1);
    return s.reduce((a, d) => a + d.total, 0) / s.length;
  });
  const dateAt = (i) => (i < n ? days[i].date : new Date(days[n - 1].date.getTime() + (i - n + 1) * DAYMS));
  const step = Math.ceil(N / (w < 460 ? 4 : 7));

  const onMove = (e) => {
    const r = host.current.getBoundingClientRect();
    const i = Math.max(0, Math.min(N - 1, Math.floor((e.clientX - r.left - m.l) / band)));
    setHover(i);
    const label = dateAt(i).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
    if (i >= n) {
      const k = i - n;
      show(e, (
        <>
          <div className="tip-h">{label} · projection</div>
          <div className="tip-v">about {Math.round(forecast.mean[k])} <span>checks</span></div>
          <div className="tip-r muted">Likely range<b>{Math.round(forecast.lo[k])} to {Math.round(forecast.hi[k])}</b></div>
        </>
      ), host.current);
      return;
    }
    const d = days[i];
    show(e, (
      <>
        <div className="tip-h">{label}</div>
        <div className="tip-v">{fmtNum(d.total)} <span>checks</span></div>
        {SYNDROMES.filter((s) => d.by[s.id] > 0).map((s) => (
          <div className="tip-r" key={s.id}><i style={{ background: s.color }} />{s.short}<b>{d.by[s.id]}</b></div>
        ))}
        <div className="tip-r muted">7-day average<b>{avg[i].toFixed(0)}</b></div>
      </>
    ), host.current);
  };

  const band_path = forecast
    ? `M${cx(n)},${y(forecast.hi[0])} ` + forecast.hi.map((v, k) => `L${cx(n + k)},${y(v)}`).join(" ") + " " +
      [...forecast.lo].map((v, k) => [v, k]).reverse().map(([v, k]) => `L${cx(n + k)},${y(v)}`).join(" ") + " Z"
    : null;

  return (
    <div className="chart-host" ref={host} style={{ height }}>
      {W > 0 && (
        <svg width={w} height={height} role="img" tabIndex={0}
          aria-label={`Daily symptom checks over ${n} days. Peak ${Math.max(...days.map((d) => d.total))} in one day.${h ? ` A dashed projection covers the next ${h} days.` : ""} A table view is available.`}
          onPointerMove={onMove} onPointerLeave={() => { hide(); setHover(null); }}
          onFocus={() => setHover(n - 1)} onBlur={() => setHover(null)}
          onKeyDown={(e) => { if (e.key === "ArrowLeft") setHover((v) => Math.max(0, (v ?? N) - 1)); if (e.key === "ArrowRight") setHover((v) => Math.min(N - 1, (v ?? -1) + 1)); }}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={m.l} x2={w - m.r} y1={y(t)} y2={y(t)} stroke="var(--line)" strokeWidth="1" />
              <text x={m.l - 8} y={y(t) + 4} textAnchor="end" className="axis">{t >= 1000 ? `${t / 1000}K` : t}</text>
            </g>
          ))}
          {days.map((d, i) => {
            let acc = 0;
            const x0 = cx(i) - barW / 2;
            const segs = SYNDROMES.filter((s) => d.by[s.id] > 0);
            return (
              <g key={i} opacity={hover === null || hover === i ? 1 : 0.55}>
                {segs.map((s, k) => {
                  const hgt = (d.by[s.id] / max) * ih;
                  const top = y(acc + d.by[s.id]);
                  acc += d.by[s.id];
                  const gap = k === 0 ? 0 : 1.5;
                  const hh = Math.max(0.5, hgt - gap);
                  return k === segs.length - 1
                    ? <path key={s.id} d={topRounded(x0, top, barW, hh, 4)} fill={s.color} />
                    : <rect key={s.id} x={x0} y={top + (hgt - hh)} width={barW} height={hh} fill={s.color} />;
                })}
              </g>
            );
          })}
          {forecast && (
            <g>
              <line x1={m.l + band * n} x2={m.l + band * n} y1={m.t} y2={m.t + ih} stroke="var(--line)" strokeWidth="1" />
              <text x={m.l + band * n + 6} y={m.t + 10} className="axis">Projection</text>
              <path d={band_path} fill="var(--ink)" opacity="0.08" />
              <polyline fill="none" stroke="var(--ink)" strokeWidth="2" strokeDasharray="5 4" strokeLinecap="round"
                points={[`${cx(n - 1)},${y(avg[n - 1])}`, ...forecast.mean.map((v, k) => `${cx(n + k)},${y(v)}`)].join(" ")} />
            </g>
          )}
          <polyline fill="none" stroke="var(--ink)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"
            points={avg.map((v, i) => `${cx(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ")} />
          {Array.from({ length: N }, (_, i) => (i % step === (N - 1) % step ? (
            <text key={i} x={cx(i)} y={height - 8} textAnchor="middle" className="axis">{fmtDate(dateAt(i))}</text>
          ) : null))}
          {hover !== null && <line x1={cx(hover)} x2={cx(hover)} y1={m.t} y2={m.t + ih} stroke="var(--ink-3)" strokeWidth="1" />}
        </svg>
      )}
      <Tip tip={tip} width={w} />
    </div>
  );
}

export function EpiTable({ days }) {
  return (
    <div className="table-wrap" tabIndex={0} role="region" aria-label="Daily checks table">
      <table className="dtable">
        <thead>
          <tr><th>Date</th><th>Total</th>{SYNDROMES.map((s) => <th key={s.id}>{s.short}</th>)}</tr>
        </thead>
        <tbody>
          {[...days].reverse().map((d) => (
            <tr key={d.d}><td>{fmtDate(d.date)}</td><td><b>{d.total}</b></td>{SYNDROMES.map((s) => <td key={s.id}>{d.by[s.id]}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ---------- Ranked bars ----------
export function HBars({ rows, color = "var(--brand)", fmt = fmtNum, max, suffix, empty = "No data in this range." }) {
  if (!rows.length) return <p className="muted-p">{empty}</p>;
  const top = max ?? Math.max(...rows.map((r) => r.n));
  return (
    <div className="hbars">
      {rows.map((r) => (
        <div className="hbar" key={r.k}>
          <div className="top"><span>{r.label || r.k}</span><b>{fmt(r.n)}{suffix}</b></div>
          <div className="track"><div className="fill" style={{ width: `${Math.max(2, (r.n / top) * 100)}%`, background: r.color || color }} /></div>
        </div>
      ))}
    </div>
  );
}

// ---------- Tall segmented bar (one whole, <= 6 parts) ----------
export function SegBar({ parts, title }) {
  const [host, W] = useWidth();
  const [tip, show, hide] = useTip();
  const total = parts.reduce((s, p) => s + p.n, 0) || 1;
  const label = parts.map((p) => `${p.label} ${Math.round((p.n / total) * 100)}%`).join(", ");
  return (
    <div className="chart-host" ref={host}>
      <div className="seg-bar" role="img" aria-label={`${title}: ${label}`}>
        {parts.filter((p) => p.n > 0).map((p) => {
          const share = p.n / total;
          return (
            <div key={p.k} className="seg-part" style={{ width: `${share * 100}%`, background: p.color, color: p.ink || "#fff" }}
              tabIndex={0}
              onPointerMove={(e) => show(e, <><div className="tip-h">{p.label}</div><div className="tip-v">{Math.round(share * 100)}% <span>{fmtNum(p.n)} checks</span></div></>, host.current)}
              onPointerLeave={hide}>
              {share * W > 56 ? `${Math.round(share * 100)}%` : ""}
            </div>
          );
        })}
      </div>
      <div className="keys">
        {parts.map((p) => <span key={p.k}><i style={{ background: p.color }} />{p.label}</span>)}
      </div>
      <Tip tip={tip} width={W} />
    </div>
  );
}

// ---------- Nigeria tile map ----------
const RAMP = ["#e7f3ef", "#b6dccf", "#6fbba3", "#2f8f77", "#0c6b58", "#084a3d"];
const lum = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};

export function TileMap({ counts, levels, metric, selected, onSelect }) {
  const [host, W] = useWidth();
  const [tip, show, hide] = useTip();
  const w = Math.max(280, W);
  const gap = 4;
  const t = Math.floor((w - gap * (GRID.cols - 1)) / GRID.cols);
  const H = GRID.rows * t + (GRID.rows - 1) * gap;
  const maxC = Math.max(1, ...Object.values(counts));
  const step = (c) => (c <= 0 ? 0 : Math.min(RAMP.length - 1, 1 + Math.floor(Math.sqrt(c / maxC) * (RAMP.length - 1.001))));

  return (
    <div className="chart-host" ref={host} style={{ height: W ? H : 300 }}>
      {W > 0 && (
        <svg width={w} height={H} role="group" aria-label="Map of Nigerian states">
          {STATES.map((s) => {
            const c = counts[s.code] || 0;
            const lv = levels[s.code];
            const x = s.x * (t + gap), y = s.y * (t + gap);
            let fill, ink;
            if (metric === "alerts") {
              fill = lv === "alert" ? "#c62828" : lv === "watch" ? "#f3b562" : "#eef3f1";
              ink = lv === "alert" ? "#fff" : "#14211d";
            } else {
              fill = RAMP[step(c)];
              ink = lum(fill) < 0.3 ? "#fff" : "#14211d";
            }
            const on = selected === s.code;
            const status = lv === "alert" ? "alert" : lv === "watch" ? "watch" : "normal";
            return (
              <g key={s.code} tabIndex={0} role="button" aria-pressed={on}
                aria-label={`${s.name}: ${fmtNum(c)} checks, ${status}`}
                onClick={() => onSelect(on ? null : s.code)}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect(on ? null : s.code); } }}
                onPointerMove={(e) => show(e, (
                  <>
                    <div className="tip-h">{s.name}</div>
                    <div className="tip-v">{fmtNum(c)} <span>checks</span></div>
                    <div className="tip-r muted">{lv === "alert" ? "Alert active" : lv === "watch" ? "On watch" : "Normal level"}</div>
                  </>
                ), host.current)}
                onPointerLeave={hide} style={{ cursor: "pointer", outline: "none" }} className="tile">
                <rect x={x} y={y} width={t} height={t} rx="8" fill={fill} />
                {on && <rect x={x + 1.5} y={y + 1.5} width={t - 3} height={t - 3} rx="7" fill="none" stroke="var(--ink)" strokeWidth="3" />}
                <text x={x + t / 2} y={y + t / 2 + (t > 40 ? -1 : 4)} textAnchor="middle" fontSize={t > 44 ? 13 : 11} fontWeight="700" fill={ink} style={{ fontFamily: "var(--font-display)" }}>{s.code}</text>
                {t > 40 && c > 0 && <text x={x + t / 2} y={y + t / 2 + 13} textAnchor="middle" fontSize="10.5" fill={ink} opacity="0.85">{fmtNum(c)}</text>}
                {lv && <path d={`M${x + t - 14},${y + 4} h10 l-5,9 z`} fill={lv === "alert" ? "#fff" : "#7a3600"} />}
              </g>
            );
          })}
        </svg>
      )}
      <Tip tip={tip} width={w} />
    </div>
  );
}

export function MapLegend({ metric }) {
  if (metric === "alerts") {
    return (
      <div className="legend">
        <span><i style={{ background: "#c62828" }} /> Alert</span>
        <span><i style={{ background: "#f3b562" }} /> Watch</span>
        <span><i style={{ background: "#eef3f1", boxShadow: "inset 0 0 0 1px var(--line)" }} /> Normal</span>
        <span className="muted-p" style={{ marginLeft: "auto" }}>Triangle marks areas with a signal</span>
      </div>
    );
  }
  return (
    <div className="legend">
      <span>Fewer checks</span>
      <span style={{ display: "inline-flex", gap: 2 }}>{RAMP.map((c) => <i key={c} style={{ background: c, borderRadius: 3, width: 18, height: 10 }} />)}</span>
      <span>More checks</span>
    </div>
  );
}
