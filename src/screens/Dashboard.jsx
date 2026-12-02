import { useEffect, useMemo, useRef, useState } from "react";
import {
  Users, Siren, Warning, MapPin, Baby, TrendUp, TrendDown, X, Copy, Check, WhatsappLogo, DownloadSimple,
  Printer, Sparkle, CaretDown, CaretUp, Info, Table, ChartBar, Crosshair, CheckCircle, SignOut, CalendarBlank,
} from "@phosphor-icons/react";
import { generateEvents } from "../lib/seed.js";
import { STATES, STATE_BY_CODE } from "../lib/geo.js";
import { SYNDROMES, SYN, TIER_LABEL, AGE_BANDS, LANGS } from "../lib/syndromes.js";
import {
  filterEvents, dailyCounts, countBy, topSymptoms, compare, detectSignals, detectResolved, stateLevels, stateCounts, lgaTable,
  fmtNum, fmtPct, fmtDelta, fmtDate, briefingFacts, toCsv, THRESHOLDS,
} from "../lib/outbreak.js";
import { forecast } from "../lib/forecast.js";
import { loadLocalEvents } from "../lib/store.js";
import { loadDashboardData, signOut } from "../lib/live.js";
import { runBriefing, engineMode } from "../engine/index.js";
import { EpiCurve, EpiTable, HBars, SegBar, Spark, NigeriaMap, MapLegend } from "../charts.jsx";
import SignIn from "./SignIn.jsx";

const DAY = 86400000;
const PRESETS = [7, 14, 30, 90];
const SEV = {
  critical: { label: "Critical", tag: "red", c: "var(--red)", bg: "var(--red-soft)" },
  high: { label: "High", tag: "red", c: "var(--red)", bg: "var(--red-soft)" },
  medium: { label: "Watch", tag: "amber", c: "var(--amber)", bg: "var(--amber-soft)" },
};
const TIER_COLOR = { emergency: "#c62828", urgent: "#d9822b", self_care: "#2b7a30" };
const WHO_LABEL = { myself: "For themselves", child: "For a child", other: "For someone else" };
const WHO_COLOR = { myself: "#2a78d6", child: "#eb6834", other: "#8d9a95" };

// Local calendar days <-> offsets from today
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const parseIso = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const daysBetween = (a, b) => Math.round((parseIso(a) - parseIso(b)) / DAY);

function Delta({ d, goodWhenDown = false }) {
  if (d === null || d === undefined) return <span className="delta flat">new</span>;
  const up = d >= 0;
  const bad = goodWhenDown ? up : false;
  const Icon = up ? TrendUp : TrendDown;
  return (
    <span className={`delta ${Math.abs(d) < 0.03 ? "flat" : bad ? "bad" : "neutral"}`}>
      <Icon size={14} weight="bold" aria-hidden="true" />{fmtDelta(d)}
      <span className="sr-only"> compared with the previous period</span>
    </span>
  );
}

function Kpi({ icon: Icon, label, value, sub, delta, spark, goodWhenDown }) {
  return (
    <div className="card kpi">
      <div className="k"><Icon size={18} aria-hidden="true" /> {label}</div>
      <div className="v">{value}</div>
      <div className="kfoot">
        <span className="ksub">{delta !== undefined ? <Delta d={delta} goodWhenDown={goodWhenDown} /> : null}{sub}</span>
        {spark && <Spark data={spark} w={84} h={26} label={`${label} trend`} />}
      </div>
    </div>
  );
}

function SignalCard({ s, active, onFocus }) {
  const [open, setOpen] = useState(false);
  const sev = SEV[s.severity];
  const syn = SYN[s.syn];
  const expPct = Math.min(100, (s.exp / Math.max(s.obs, s.exp)) * 100);
  const fc = useMemo(() => forecast(s.series, 7), [s.series]);
  const range = fc ? [Math.round(fc.lo.reduce((a, b) => a + b, 0)), Math.round(fc.hi.reduce((a, b) => a + b, 0))] : null;
  return (
    <article className={`card signal ${active ? "active" : ""}`}>
      <button className="signal-btn" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="sev-ic" style={{ background: sev.bg, color: sev.c }}><Warning size={22} weight="fill" aria-hidden="true" /></span>
        <span className="sig-main">
          <span className="sig-top">
            <b>{s.place}</b>
            <span className={`tag ${sev.tag}`}>{sev.label.toUpperCase()}</span>
          </span>
          <span className="sig-syn"><i style={{ background: syn.color }} />{s.synLabel}</span>
          <span className="sig-nums"><b>{s.obs}</b> cases in 7 days <span className="muted">· usually about {Math.round(s.exp)}</span> <span className="times">{s.ratio >= 10 ? "10+" : s.ratio.toFixed(1)}× usual</span></span>
          <span className="meter" aria-hidden="true"><i style={{ width: `${expPct}%` }} /></span>
        </span>
        <span className="sig-side">
          <Spark data={s.series} color={sev.c} w={92} h={34} baseline={s.exp / 7} label={`Daily cases in ${s.place}, last 21 days`} />
          {open ? <CaretUp size={18} aria-hidden="true" /> : <CaretDown size={18} aria-hidden="true" />}
        </span>
      </button>
      {open && (
        <div className="signal-open">
          <dl className="facts">
            <div><dt>Confidence</dt><dd>{s.confidence}</dd></div>
            <div><dt>Emergencies</dt><dd>{s.emergencies} in 7 days</dd></div>
            <div><dt>Signal strength</dt><dd>z = {s.z.toFixed(1)}</dd></div>
          </dl>
          {fc && (
            <p className="soft action"><strong>If the trend continues. </strong>About {Math.round(fc.total)} cases in the next 7 days (likely between {range[0]} and {range[1]}). This is a projection, not a prediction.</p>
          )}
          {s.action && <p className="soft action"><strong>Suggested next step. </strong>{s.action}</p>}
          <button className="btn sm primary" onClick={onFocus}><Crosshair size={18} aria-hidden="true" /> Focus the dashboard on {s.lga || s.stateName}</button>
        </div>
      )}
    </article>
  );
}

function Segmented({ value, onChange, options, label }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.v} aria-pressed={value === o.v} onClick={() => onChange(o.v)}>{o.t}</button>
      ))}
    </div>
  );
}

function DashboardView({ data, onSignOut }) {
  const NOW = useMemo(() => Date.now(), []);
  const live = data.mode === "live";
  const lockedState = live && data.role === "state" ? data.state : null;

  const [preset, setPreset] = useState(30);
  const [from, setFrom] = useState(() => iso(new Date(NOW - 29 * DAY)));
  const [to, setTo] = useState(() => iso(new Date(NOW)));
  const [syn, setSyn] = useState("all");
  const [tier, setTier] = useState("all");
  const [sel, setSel] = useState(lockedState);
  const [metric, setMetric] = useState("alerts");
  const [table, setTable] = useState(false);
  const [report, setReport] = useState(null);
  const [writing, setWriting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [methods, setMethods] = useState(false);
  const [showResolved, setShowResolved] = useState(false);
  const abortRef = useRef(null);
  const shared = engineMode() === "shared";

  // Window = a number of days ending `offset` days ago
  const today = iso(new Date(NOW));
  const { days, offset } = useMemo(() => {
    if (preset !== "custom") return { days: preset, offset: 0 };
    const toOff = Math.max(0, daysBetween(today, to));
    const fromOff = Math.min(89, Math.max(toOff, daysBetween(today, from)));
    return { days: fromOff - toOff + 1, offset: toOff };
  }, [preset, from, to, today]);
  const rangeLabel = preset === "custom" ? `${fmtDate(parseIso(from))} to ${fmtDate(parseIso(to))}` : `last ${days} days`;

  const localN = useMemo(() => (live ? 0 : loadLocalEvents().length), [live]);
  const all = useMemo(() => (live ? data.events : [...generateEvents(NOW), ...loadLocalEvents()]), [live, data, NOW]);
  const signalsAll = useMemo(() => detectSignals(all, NOW), [all, NOW]);
  const resolvedAll = useMemo(() => detectResolved(all, NOW, signalsAll), [all, NOW, signalsAll]);

  const keep = (s) => (syn === "all" || s.syn === syn) && (!sel || s.state === sel);
  const signals = signalsAll.filter(keep);
  const resolved = resolvedAll.filter(keep);
  const levels = useMemo(() => stateLevels(signalsAll), [signalsAll]);

  const mapEvents = useMemo(() => filterEvents(all, NOW, { days, offset, syn, tier }), [all, NOW, days, offset, syn, tier]);
  const counts = useMemo(() => stateCounts(mapEvents), [mapEvents]);
  const scoped = useMemo(() => (sel ? mapEvents.filter((e) => e.state === sel) : mapEvents), [mapEvents, sel]);

  const series = useMemo(() => dailyCounts(scoped, NOW, days, offset), [scoped, NOW, days, offset]);
  const fc = useMemo(() => (offset === 0 && series.length >= 7 ? forecast(series.map((d) => d.total), 7) : null), [series, offset]);
  const cmp = useMemo(() => compare(all, NOW, days, { syn, tier, state: sel || "all", offset }), [all, NOW, days, syn, tier, sel, offset]);
  const emergencies = useMemo(() => scoped.filter((e) => e.tier === "emergency"), [scoped]);
  const children = scoped.filter((e) => e.who === "child").length;
  const emShare = scoped.length ? emergencies.length / scoped.length : 0;
  const sparkTotal = series.slice(-14).map((d) => d.total);
  const sparkEm = useMemo(() => dailyCounts(emergencies, NOW, days, offset).slice(-14).map((d) => d.total), [emergencies, NOW, days, offset]);
  const statesReporting = new Set(scoped.map((e) => e.state)).size;
  const alertN = signalsAll.filter((s) => s.level === "alert").length;
  const watchN = signalsAll.length - alertN;

  const synRows = useMemo(() => {
    const base = filterEvents(all, NOW, { days, offset, tier, state: sel || "all" });
    return SYNDROMES.map((s) => {
      const mine = base.filter((e) => e.syn === s.id);
      const c = compare(all, NOW, Math.min(days, 45), { syn: s.id, tier, state: sel || "all", offset });
      return { s, n: mine.length, delta: c.delta, spark: dailyCounts(mine, NOW, Math.min(days, 30), offset).map((d) => d.total) };
    });
  }, [all, NOW, days, offset, tier, sel]);

  const tierParts = ["emergency", "urgent", "self_care"].map((k) => ({ k, label: TIER_LABEL[k], color: TIER_COLOR[k], n: scoped.filter((e) => e.tier === k).length }));
  const whoParts = ["myself", "child", "other"].map((k) => ({ k, label: WHO_LABEL[k], color: WHO_COLOR[k], n: scoped.filter((e) => e.who === k).length }));
  const ageRows = countBy(scoped, "age", AGE_BANDS);
  const symRows = topSymptoms(scoped, 8);
  const langRows = countBy(scoped, "lang", LANGS);
  const web = scoped.filter((e) => e.src === "web").length;

  const selState = sel ? STATE_BY_CODE[sel] : null;
  const lgas = sel ? lgaTable(scoped, sel).filter((l) => l.k).slice(0, 8) : [];

  useEffect(() => () => abortRef.current?.abort(), []);

  const writeReport = async () => {
    abortRef.current?.abort();
    const ac = new AbortController(); abortRef.current = ac;
    setWriting(true); setReport(null);
    try {
      const r = await runBriefing(briefingFacts(all, NOW, days, signalsAll, offset), ac.signal);
      if (!ac.signal.aborted) setReport(r);
    } catch { /* aborted */ }
    finally { if (!ac.signal.aborted) setWriting(false); }
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(report.text); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* clipboard blocked */ }
  };
  const download = () => {
    try {
      const url = URL.createObjectURL(new Blob([toCsv(scoped)], { type: "text/csv" }));
      const a = document.createElement("a"); a.href = url; a.download = `medfirst-checks-${days}d.csv`; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch { /* blocked */ }
  };
  const focusSignal = (s) => { if (!lockedState) setSel(s.state); setSyn(s.syn); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const reset = () => { setSel(lockedState); setSyn("all"); setTier("all"); setPreset(30); };
  const dirty = (sel && !lockedState) || syn !== "all" || tier !== "all" || preset !== 30;
  const scopeLabel = `${selState ? selState.name : "All of Nigeria"}${syn !== "all" ? `, ${SYN[syn].short.toLowerCase()}` : ""}${tier !== "all" ? `, ${TIER_LABEL[tier].toLowerCase()}` : ""}`;

  return (
    <main className="page wide dash">
      <div className="dash-head">
        <div>
          <h1>Outbreak surveillance</h1>
          <p className="muted-p">Anonymous symptom checks, grouped and screened every day for unusual clusters.</p>
        </div>
        <div className="head-tags">
          {live
            ? <span className="tag green">Live data · {lockedState ? STATE_BY_CODE[lockedState].name : "National"}</span>
            : <span className="tag amber">Demonstration data</span>}
          {live && <button className="btn ghost sm" onClick={() => { signOut(); onSignOut(); }}><SignOut size={16} aria-hidden="true" /> Sign out</button>}
        </div>
      </div>

      <div className="filters" role="region" aria-label="Filters">
        <div className="frow">
          <Segmented label="Time range" value={preset} onChange={setPreset}
            options={[...PRESETS.map((d) => ({ v: d, t: `${d} days` })), { v: "custom", t: "Custom" }]} />
          {preset === "custom" && (
            <span className="dates">
              <CalendarBlank size={18} aria-hidden="true" />
              <label><span className="sr-only">From</span><input type="date" value={from} min={iso(new Date(NOW - 89 * DAY))} max={to} onChange={(e) => e.target.value && setFrom(e.target.value)} /></label>
              <span aria-hidden="true">to</span>
              <label><span className="sr-only">To</span><input type="date" value={to} min={from} max={today} onChange={(e) => e.target.value && setTo(e.target.value)} /></label>
            </span>
          )}
          <label className="fsel"><span className="sr-only">Symptom group</span>
            <select value={syn} onChange={(e) => setSyn(e.target.value)}>
              <option value="all">All symptom groups</option>
              {SYNDROMES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </label>
          <label className="fsel"><span className="sr-only">Urgency</span>
            <select value={tier} onChange={(e) => setTier(e.target.value)}>
              <option value="all">All urgency levels</option>
              <option value="emergency">Emergency only</option>
              <option value="urgent">Urgent only</option>
              <option value="self_care">Self-care only</option>
            </select>
          </label>
          {dirty && <button className="btn ghost sm" onClick={reset}><X size={16} aria-hidden="true" /> Clear filters</button>}
        </div>
        <p className="scope" aria-live="polite">Showing {fmtNum(scoped.length)} checks · {scopeLabel} · {rangeLabel}{localN ? ` · includes ${localN} from this device` : ""}</p>
      </div>

      <div className="kpis">
        <Kpi icon={Users} label="Symptom checks" value={fmtNum(scoped.length)} delta={cmp.delta} sub=" vs previous" spark={sparkTotal} />
        <Kpi icon={Siren} label="Emergencies" value={fmtNum(emergencies.length)} sub={` ${fmtPct(emShare, 1)} of checks`} spark={sparkEm} />
        <Kpi icon={Warning} label="Active signals" value={`${alertN} alert${alertN === 1 ? "" : "s"}`} sub={` + ${watchN} on watch`} />
        <Kpi icon={MapPin} label="States reporting" value={`${statesReporting} of 37`} sub=" including FCT" />
        <Kpi icon={Baby} label="Checks for children" value={fmtPct(scoped.length ? children / scoped.length : 0)} sub={` ${fmtNum(children)} checks`} />
      </div>

      <div className="split">
        <section aria-labelledby="map-h" className="card">
          <div className="card-head">
            <h2 id="map-h">Outbreak map of Nigeria</h2>
            <Segmented label="Map colouring" value={metric} onChange={setMetric} options={[{ v: "alerts", t: "Unusual activity" }, { v: "volume", t: "Checks" }]} />
          </div>
          <div className="map-pad"><NigeriaMap counts={counts} levels={levels} metric={metric} selected={sel} onSelect={(c) => { if (!lockedState) setSel(c); }} /></div>
          {!lockedState && (
            <label className="fsel map-jump"><span className="sr-only">Choose a state</span>
              <select value={sel || ""} onChange={(e) => setSel(e.target.value || null)}>
                <option value="">Choose a state</option>
                {[...STATES].sort((a, b) => a.name.localeCompare(b.name)).map((st) => <option key={st.code} value={st.code}>{st.name}</option>)}
              </select>
            </label>
          )}
          <MapLegend metric={metric} />
          {selState && (
            <div className="drill">
              <div className="drill-h">
                <div><h3>{selState.name}</h3><span className="muted-p">{fmtNum(scoped.length)} checks, {fmtPct(scoped.length / Math.max(1, mapEvents.length), 1)} of the national total</span></div>
                {!lockedState && <button className="iconbtn" onClick={() => setSel(null)} aria-label={`Close ${selState.name}`}><X size={20} aria-hidden="true" /></button>}
              </div>
              <h4 className="mini-h">Where in {selState.name}</h4>
              {lgas.length ? <HBars rows={lgas.map((l) => ({ ...l, label: l.k }))} /> : <p className="muted-p">Local area detail is not collected on live data, to protect privacy.</p>}
              <h4 className="mini-h">Symptom groups here</h4>
              <SegBar title={`Symptom groups in ${selState.name}`} parts={SYNDROMES.map((s) => ({ k: s.id, label: s.short, color: s.color, n: scoped.filter((e) => e.syn === s.id).length }))} />
            </div>
          )}
        </section>

        <section aria-labelledby="sig-h">
          <div className="sec-head"><h2 id="sig-h">Signals needing attention</h2><span className="tag red">{alertN} alert · {watchN} watch</span></div>
          {signals.length === 0 && <div className="card pad muted-p">No unusual activity for this selection. Routine monitoring continues.</div>}
          {signals.slice(0, 6).map((s) => (
            <SignalCard key={s.id} s={s} active={sel === s.state} onFocus={() => focusSignal(s)} />
          ))}
          {signals.length > 6 && <p className="muted-p" style={{ padding: "4px 2px" }}>{signals.length - 6} lower priority signals not shown.</p>}

          {resolved.length > 0 && (
            <div className="card resolved">
              <button className="methods-btn" aria-expanded={showResolved} onClick={() => setShowResolved(!showResolved)}>
                <CheckCircle size={20} weight="fill" color="var(--green)" aria-hidden="true" /> <b>Recently resolved ({resolved.length})</b>
                {showResolved ? <CaretUp size={18} aria-hidden="true" /> : <CaretDown size={18} aria-hidden="true" />}
              </button>
              {showResolved && (
                <ul className="res-list">
                  {resolved.map((r) => (
                    <li key={r.id}>
                      <div className="res-top"><b>{r.place}</b><span className="tag green">RESOLVED</span></div>
                      <span className="sig-syn"><i style={{ background: SYN[r.syn].color }} />{r.synLabel}</span>
                      <span className="muted-p">Peaked about {r.peakedAgo} days ago at {r.peakObs} cases a week. Now {r.nowObs} a week, back near the usual level.</span>
                      <Spark data={r.series} color="var(--green)" w={180} h={30} label={`Daily cases in ${r.place}, last 35 days`} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </section>
      </div>

      <section className="card" aria-labelledby="epi-h" style={{ marginTop: 14 }}>
        <div className="card-head">
          <div><h2 id="epi-h">Daily symptom checks</h2><p className="muted-p">{scopeLabel}. The solid line is the 7-day average.{fc ? " The dashed line and shaded band project the next 7 days if the trend continues." : ""}</p></div>
          <button className="btn sm" onClick={() => setTable(!table)} aria-pressed={table}>{table ? <ChartBar size={18} aria-hidden="true" /> : <Table size={18} aria-hidden="true" />}{table ? "View chart" : "View table"}</button>
        </div>
        <div className="card-body">
          {table ? <EpiTable days={series} /> : <EpiCurve days={series} forecast={fc} />}
          <div className="keys" style={{ marginTop: 12 }}>
            {SYNDROMES.map((s) => <span key={s.id}><i style={{ background: s.color }} />{s.label}</span>)}
            <span><i style={{ background: "var(--ink)", height: 3, width: 14, borderRadius: 2 }} />7-day average</span>
            {fc && <span><i style={{ background: "rgba(20,33,29,0.14)", width: 14, height: 10 }} />Projection range</span>}
          </div>
        </div>
      </section>

      <section aria-labelledby="syn-h" style={{ marginTop: 14 }}>
        <div className="sec-head"><h2 id="syn-h">By symptom group</h2></div>
        <div className="syn-grid">
          {synRows.map(({ s, n, delta, spark }) => (
            <button key={s.id} className={`card syn-card ${syn === s.id ? "on" : ""}`} aria-pressed={syn === s.id} onClick={() => setSyn(syn === s.id ? "all" : s.id)}>
              <span className="syn-name"><i style={{ background: s.color }} />{s.short}</span>
              <span className="syn-n">{fmtNum(n)}</span>
              <span className="syn-foot"><Delta d={delta} goodWhenDown /><Spark data={spark} color={s.color} w={70} h={24} label={`${s.label} trend`} /></span>
            </button>
          ))}
        </div>
      </section>

      <div className="dgrid" style={{ marginTop: 14 }}>
        <section className="card pad" aria-label="Urgency"><h2>How urgent were the checks</h2><SegBar title="Urgency" parts={tierParts} /></section>
        <section className="card pad" aria-label="Who the check was for"><h2>Who the check was for</h2><SegBar title="Who the check was for" parts={whoParts} /></section>
        <section className="card pad" aria-label="Age"><h2>Age of patients</h2><HBars rows={ageRows.map((r) => ({ ...r, label: r.k }))} /></section>
        <section className="card pad" aria-label="Symptoms"><h2>Most reported symptoms</h2><HBars rows={symRows.map((r) => ({ ...r, label: r.k[0].toUpperCase() + r.k.slice(1) }))} /></section>
        <section className="card pad" aria-label="Languages"><h2>Languages used</h2><HBars rows={langRows.map((r) => ({ ...r, label: r.k }))} fmt={(n) => fmtPct(n / Math.max(1, scoped.length))} /></section>
        <section className="card pad" aria-label="Channels"><h2>How people reached us</h2>
          <SegBar title="Channel" parts={[
            { k: "web", label: "Web app", color: "#2a78d6", n: web },
            { k: "wa", label: "WhatsApp", color: "#1baf7a", ink: "#14211d", n: scoped.length - web },
          ]} />
        </section>
      </div>

      <section className="card report" aria-labelledby="rep-h" style={{ marginTop: 14 }}>
        <div className="card-head">
          <div><h2 id="rep-h">Situation report</h2><p className="muted-p">A short written summary for the state team, built from the signals above.</p></div>
          <button className="btn primary sm" onClick={writeReport} disabled={writing}><Sparkle size={18} weight="fill" aria-hidden="true" />{writing ? "Writing" : report ? "Write again" : "Write report"}</button>
        </div>
        <div className="card-body">
          {!report && !writing && <p className="muted-p">Press “Write report” to get a briefing you can copy or send. It covers the top signals, how far they are above normal, and what to do next.</p>}
          {writing && <div className="typing" aria-label="Writing the report"><i /><i /><i /></div>}
          {report && (
            <>
              <div className="soft brief" aria-live="polite">{report.text}</div>
              <p className="muted-p" style={{ marginTop: 8 }}>{report.by === "claude" ? "Written by Claude from the facts above. Check before sharing." : "Built from the signals above."}</p>
              <div className="row wrap" style={{ marginTop: 12 }}>
                <button className="btn sm" onClick={copy}>{copied ? <Check size={18} weight="bold" aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}{copied ? "Copied" : "Copy"}</button>
                <a className="btn sm" target="_blank" rel="noopener noreferrer" href={`https://wa.me/?text=${encodeURIComponent(report.text)}`}><WhatsappLogo size={18} aria-hidden="true" /> Send on WhatsApp</a>
                {!shared && <button className="btn sm" onClick={() => window.print()}><Printer size={18} aria-hidden="true" /> Print</button>}
              </div>
            </>
          )}
          {!shared && (
            <div className="row wrap" style={{ marginTop: report ? 8 : 12 }}>
              <button className="btn sm ghost" onClick={download}><DownloadSimple size={18} aria-hidden="true" /> Download these checks (CSV)</button>
            </div>
          )}
        </div>
      </section>

      <section className="card pad methods" style={{ marginTop: 14 }}>
        <button className="methods-btn" aria-expanded={methods} onClick={() => setMethods(!methods)}>
          <Info size={20} aria-hidden="true" /> <b>How signals are found</b> {methods ? <CaretUp size={18} aria-hidden="true" /> : <CaretDown size={18} aria-hidden="true" />}
        </button>
        {methods && (
          <div className="methods-body">
            <p>Every check is grouped into a symptom group. For each area and group, we compare the last 7 days with the usual week, taken from the 28 days before. The gap is scored with z = (observed − expected) ÷ √(expected + 1).</p>
            <p><strong>Alert:</strong> at least {THRESHOLDS.alert.obs} cases, {THRESHOLDS.alert.ratio}× the usual level or more, and z of {THRESHOLDS.alert.z} or more. <strong>Watch:</strong> at least {THRESHOLDS.watch.obs} cases, {THRESHOLDS.watch.ratio}× or more, and z of {THRESHOLDS.watch.z} or more. Fever with rash or stiff neck is treated as critical because of measles and meningitis risk.</p>
            <p><strong>Resolved</strong> means a cluster that reached alert level one to four weeks ago and is now back near its usual level. <strong>Projections</strong> extend the recent level and slope with the slope fading over time. They ignore weekly cycles and are a guide to where the trend points, not a forecast of exact numbers.</p>
            <p>Signals are early warnings for health officers to investigate. They are not confirmed outbreaks.{live ? ` Live data comes from checks people chose to share. Days with fewer than ${data.minCell} checks in a state are hidden, and no names, phone numbers or exact locations are collected.` : " This view uses a demonstration dataset plus any checks made on this device. No names, phone numbers or exact locations are collected."}</p>
          </div>
        )}
      </section>

      <footer className="footer">
        <strong>MedFirst AI by Evotekra Digital Limited</strong>
        Powered by Claude (Anthropic)
      </footer>
    </main>
  );
}

export default function Dashboard() {
  const [data, setData] = useState({ mode: "loading" });
  useEffect(() => {
    const ac = new AbortController();
    loadDashboardData(ac.signal).then(setData).catch(() => {});
    return () => ac.abort();
  }, []);

  if (data.mode === "loading") return <main className="page wide"><p className="muted-p" style={{ padding: "40px 0" }} role="status">Loading the dashboard</p></main>;
  if (data.mode === "signin" || data.mode === "noaccess") return <SignIn denied={data.mode === "noaccess"} onDemo={() => setData({ mode: "demo" })} />;
  return <DashboardView data={data} onSignOut={() => setData({ mode: "signin" })} />;
}
