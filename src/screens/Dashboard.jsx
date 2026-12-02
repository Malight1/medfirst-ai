import { useEffect, useMemo, useRef, useState } from "react";
import {
  Users, Siren, Warning, MapPin, Baby, TrendUp, TrendDown, X, Copy, Check, WhatsappLogo, DownloadSimple,
  Printer, Sparkle, CaretDown, CaretUp, Info, Table, ChartBar, Crosshair,
} from "@phosphor-icons/react";
import { generateEvents } from "../lib/seed.js";
import { STATE_BY_CODE } from "../lib/geo.js";
import { SYNDROMES, SYN, TIER_LABEL, AGE_BANDS, LANGS } from "../lib/syndromes.js";
import {
  filterEvents, dailyCounts, countBy, topSymptoms, compare, detectSignals, stateLevels, stateCounts, lgaTable,
  fmtNum, fmtPct, fmtDelta, briefingFacts, toCsv, THRESHOLDS,
} from "../lib/outbreak.js";
import { loadLocalEvents } from "../lib/store.js";
import { runBriefing, engineMode } from "../engine/index.js";
import { EpiCurve, EpiTable, HBars, SegBar, Spark, TileMap, MapLegend } from "../charts.jsx";

const NOW = Date.now();
const SEED = generateEvents(NOW);

const RANGES = [7, 14, 30, 90];
const SEV = {
  critical: { label: "Critical", tag: "red", c: "var(--red)", bg: "var(--red-soft)" },
  high: { label: "High", tag: "red", c: "var(--red)", bg: "var(--red-soft)" },
  medium: { label: "Watch", tag: "amber", c: "var(--amber)", bg: "var(--amber-soft)" },
};
const TIER_COLOR = { emergency: "#c62828", urgent: "#d9822b", self_care: "#2b7a30" };
const WHO_LABEL = { myself: "For themselves", child: "For a child", other: "For someone else" };
const WHO_COLOR = { myself: "#2a78d6", child: "#eb6834", other: "#8d9a95" };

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

export default function Dashboard() {
  const [days, setDays] = useState(30);
  const [syn, setSyn] = useState("all");
  const [tier, setTier] = useState("all");
  const [sel, setSel] = useState(null);
  const [metric, setMetric] = useState("alerts");
  const [table, setTable] = useState(false);
  const [report, setReport] = useState(null);
  const [writing, setWriting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [methods, setMethods] = useState(false);
  const abortRef = useRef(null);
  const shared = engineMode() === "shared";

  const local = useMemo(loadLocalEvents, []);
  const all = useMemo(() => [...SEED, ...local], [local]);
  const signalsAll = useMemo(() => detectSignals(all, NOW), [all]);

  const signals = signalsAll.filter((s) => (syn === "all" || s.syn === syn) && (!sel || s.state === sel));
  const levels = useMemo(() => stateLevels(signalsAll), [signalsAll]);

  const mapEvents = useMemo(() => filterEvents(all, NOW, { days, syn, tier }), [all, days, syn, tier]);
  const counts = useMemo(() => stateCounts(mapEvents), [mapEvents]);
  const scoped = useMemo(() => (sel ? mapEvents.filter((e) => e.state === sel) : mapEvents), [mapEvents, sel]);

  const series = useMemo(() => dailyCounts(scoped, NOW, days), [scoped, days]);
  const cmp = useMemo(() => compare(all, NOW, days, { syn, tier, state: sel || "all" }), [all, days, syn, tier, sel]);
  const emergencies = useMemo(() => scoped.filter((e) => e.tier === "emergency"), [scoped]);
  const children = scoped.filter((e) => e.who === "child").length;
  const emShare = scoped.length ? emergencies.length / scoped.length : 0;
  const sparkTotal = series.slice(-14).map((d) => d.total);
  const sparkEm = useMemo(() => dailyCounts(emergencies, NOW, days).slice(-14).map((d) => d.total), [emergencies, days]);
  const statesReporting = new Set(scoped.map((e) => e.state)).size;
  const alertN = signalsAll.filter((s) => s.level === "alert").length;
  const watchN = signalsAll.length - alertN;

  const synRows = useMemo(() => {
    const base = filterEvents(all, NOW, { days, tier, state: sel || "all" });
    return SYNDROMES.map((s) => {
      const mine = base.filter((e) => e.syn === s.id);
      const c = compare(all, NOW, Math.min(days, 45), { syn: s.id, tier, state: sel || "all" });
      return { s, n: mine.length, delta: c.delta, spark: dailyCounts(mine, NOW, Math.min(days, 30)).map((d) => d.total) };
    });
  }, [all, days, tier, sel]);

  const tierParts = ["emergency", "urgent", "self_care"].map((k) => ({ k, label: TIER_LABEL[k], color: TIER_COLOR[k], n: scoped.filter((e) => e.tier === k).length }));
  const whoParts = ["myself", "child", "other"].map((k) => ({ k, label: WHO_LABEL[k], color: WHO_COLOR[k], n: scoped.filter((e) => e.who === k).length }));
  const ageRows = countBy(scoped, "age", AGE_BANDS);
  const symRows = topSymptoms(scoped, 8);
  const langRows = countBy(scoped, "lang", LANGS);
  const web = scoped.filter((e) => e.src === "web").length;

  const selState = sel ? STATE_BY_CODE[sel] : null;
  const lgas = sel ? lgaTable(scoped, sel).slice(0, 8) : [];

  useEffect(() => () => abortRef.current?.abort(), []);

  const writeReport = async () => {
    abortRef.current?.abort();
    const ac = new AbortController(); abortRef.current = ac;
    setWriting(true); setReport(null);
    try {
      const r = await runBriefing(briefingFacts(all, NOW, days, signalsAll), ac.signal);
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
  const focusSignal = (s) => { setSel(s.state); setSyn(s.syn); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const reset = () => { setSel(null); setSyn("all"); setTier("all"); };
  const dirty = sel || syn !== "all" || tier !== "all";
  const scopeLabel = `${selState ? selState.name : "All of Nigeria"}${syn !== "all" ? `, ${SYN[syn].short.toLowerCase()}` : ""}${tier !== "all" ? `, ${TIER_LABEL[tier].toLowerCase()}` : ""}`;

  return (
    <main className="page wide dash">
      <div className="dash-head">
        <div>
          <h1>Outbreak surveillance</h1>
          <p className="muted-p">Anonymous symptom checks, grouped and screened every day for unusual clusters.</p>
        </div>
        <span className="live"><i /> Live view</span>
      </div>

      <div className="filters" role="region" aria-label="Filters">
        <div className="frow">
          <Segmented label="Time range" value={days} onChange={setDays} options={RANGES.map((d) => ({ v: d, t: `${d} days` }))} />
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
        <p className="scope" aria-live="polite">Showing {fmtNum(scoped.length)} checks · {scopeLabel} · last {days} days{local.length ? ` · includes ${local.length} from this device` : ""}</p>
      </div>

      <div className="kpis">
        <Kpi icon={Users} label="Symptom checks" value={fmtNum(scoped.length)} delta={cmp.delta} sub=" vs previous" spark={sparkTotal} />
        <Kpi icon={Siren} label="Emergencies" value={fmtNum(emergencies.length)} sub={` ${fmtPct(emShare, 1)} of checks`} spark={sparkEm} />
        <Kpi icon={Warning} label="Active signals" value={`${alertN} alert${alertN === 1 ? "" : "s"}`} sub={` + ${watchN} on watch`} />
        <Kpi icon={MapPin} label="States reporting" value={`${statesReporting} of 37`} sub=" including FCT" />
        <Kpi icon={Baby} label="Checks for children" value={fmtPct(scoped.length ? children / scoped.length : 0)} sub={` ${fmtNum(children)} checks`} />
      </div>

      <div className="split">
        <section aria-labelledby="sig-h">
          <div className="sec-head"><h2 id="sig-h">Signals needing attention</h2><span className="tag red">{alertN} alert · {watchN} watch</span></div>
          {signals.length === 0 && <div className="card pad muted-p">No unusual activity for this selection. Routine monitoring continues.</div>}
          {signals.slice(0, 6).map((s) => (
            <SignalCard key={s.id} s={s} active={sel === s.state} onFocus={() => focusSignal(s)} />
          ))}
          {signals.length > 6 && <p className="muted-p" style={{ padding: "4px 2px" }}>{signals.length - 6} lower priority signals not shown.</p>}
        </section>

        <section aria-labelledby="map-h" className="card">
          <div className="card-head">
            <h2 id="map-h">States at a glance</h2>
            <Segmented label="Map colouring" value={metric} onChange={setMetric} options={[{ v: "alerts", t: "Unusual activity" }, { v: "volume", t: "Checks" }]} />
          </div>
          <div className="map-pad"><TileMap counts={counts} levels={levels} metric={metric} selected={sel} onSelect={setSel} /></div>
          <MapLegend metric={metric} />
          {selState && (
            <div className="drill">
              <div className="drill-h">
                <div><h3>{selState.name}</h3><span className="muted-p">{fmtNum(scoped.length)} checks, {fmtPct(scoped.length / Math.max(1, mapEvents.length), 1)} of the national total</span></div>
                <button className="iconbtn" onClick={() => setSel(null)} aria-label={`Close ${selState.name}`}><X size={20} aria-hidden="true" /></button>
              </div>
              <h4 className="mini-h">Where in {selState.name}</h4>
              <HBars rows={lgas.map((l) => ({ ...l, label: l.k }))} empty="No checks here in this range." />
              <h4 className="mini-h">Symptom groups here</h4>
              <SegBar title={`Symptom groups in ${selState.name}`} parts={SYNDROMES.map((s) => ({ k: s.id, label: s.short, color: s.color, n: scoped.filter((e) => e.syn === s.id).length }))} />
            </div>
          )}
        </section>
      </div>

      <section className="card" aria-labelledby="epi-h" style={{ marginTop: 14 }}>
        <div className="card-head">
          <div><h2 id="epi-h">Daily symptom checks</h2><p className="muted-p">{scopeLabel}. The line shows the 7-day average.</p></div>
          <button className="btn sm" onClick={() => setTable(!table)} aria-pressed={table}>{table ? <ChartBar size={18} aria-hidden="true" /> : <Table size={18} aria-hidden="true" />}{table ? "View chart" : "View table"}</button>
        </div>
        <div className="card-body">
          {table ? <EpiTable days={series} /> : <EpiCurve days={series} />}
          <div className="keys" style={{ marginTop: 12 }}>
            {SYNDROMES.map((s) => <span key={s.id}><i style={{ background: s.color }} />{s.label}</span>)}
            <span><i style={{ background: "var(--ink)", height: 3, width: 14, borderRadius: 2 }} />7-day average</span>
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
        <section className="card pad" aria-label="Urgency">
          <h2>How urgent were the checks</h2>
          <SegBar title="Urgency" parts={tierParts} />
        </section>
        <section className="card pad" aria-label="Who the check was for">
          <h2>Who the check was for</h2>
          <SegBar title="Who the check was for" parts={whoParts} />
        </section>
        <section className="card pad" aria-label="Age">
          <h2>Age of patients</h2>
          <HBars rows={ageRows.map((r) => ({ ...r, label: r.k }))} />
        </section>
        <section className="card pad" aria-label="Symptoms">
          <h2>Most reported symptoms</h2>
          <HBars rows={symRows.map((r) => ({ ...r, label: r.k[0].toUpperCase() + r.k.slice(1) }))} />
        </section>
        <section className="card pad" aria-label="Languages">
          <h2>Languages used</h2>
          <HBars rows={langRows.map((r) => ({ ...r, label: r.k }))} fmt={(n) => fmtPct(n / Math.max(1, scoped.length))} />
        </section>
        <section className="card pad" aria-label="Channels">
          <h2>How people reached us</h2>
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
            <p>Signals are early warnings for health officers to investigate. They are not confirmed outbreaks. The data shown is a demonstration set plus any checks made on this device. No names, phone numbers or exact locations are collected.</p>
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
