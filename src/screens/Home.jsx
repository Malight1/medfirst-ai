import { useState } from "react";
import { ChatCircleDots, Globe, WhatsappLogo, Siren, FileText, ShieldCheck, Phone, MapTrifold, ClockCounterClockwise, X, Trash } from "@phosphor-icons/react";
import { EmergencyNumber, ResultCard, TIERS } from "../components.jsx";
import { loadHistory, clearLocal } from "../lib/store.js";

const WHO_NOUN = { myself: "For me", child: "For my child", other: "For someone else" };
const when = (t) => new Date(t).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

function Recent() {
  const [items, setItems] = useState(loadHistory);
  const [open, setOpen] = useState(null);
  if (!items.length) return null;
  return (
    <section className="section" style={{ paddingTop: 0 }} aria-labelledby="recent">
      <h2 id="recent" style={{ display: "flex", alignItems: "center", gap: 8 }}><ClockCounterClockwise size={22} aria-hidden="true" /> Your recent checks</h2>
      <div className="stack">
        {items.slice(0, 3).map((h) => {
          const t = TIERS[h.tier];
          return (
            <button key={h.id} className="opt" onClick={() => setOpen(h)}>
              <span className="ic" style={{ background: t.bg, color: t.color }}><t.Icon size={24} weight="fill" aria-hidden="true" /></span>
              <span>{h.headline}<small>{WHO_NOUN[h.who]} · {when(h.t)}</small></span>
            </button>
          );
        })}
      </div>
      <button className="btn ghost sm" style={{ marginTop: 10 }} onClick={() => { clearLocal(); setItems([]); }}><Trash size={18} aria-hidden="true" /> Clear history on this device</button>
      {open && (
        <div className="sheet" role="dialog" aria-modal="true" aria-label="Saved result">
          <div className="sheet-in">
            <button className="iconbtn sheet-x" onClick={() => setOpen(null)} aria-label="Close"><X size={22} aria-hidden="true" /></button>
            <ResultCard result={open.result} />
          </div>
        </div>
      )}
    </section>
  );
}

const STEPS = [
  { t: "Tell us who needs help", d: "Yourself, your child, or someone else. We adjust the questions to fit." },
  { t: "Describe the symptoms", d: "Type in the language you are most comfortable with." },
  { t: "Get your urgency level", d: "Emergency, urgent or self-care, with clear next steps and a link to find a clinic." },
];

const FEATURES = [
  { Icon: Globe, t: "Five languages", d: "English, Pidgin, Yoruba, Hausa and Igbo." },
  { Icon: Siren, t: "Emergency mode", d: "Clear danger signs go straight to a call 112 screen." },
  { Icon: WhatsappLogo, t: "Share with family", d: "Send your result to a relative on WhatsApp in one tap." },
  { Icon: FileText, t: "Outbreak reports", d: "Anonymous results help health teams see clusters early." },
];

export default function Home({ go }) {
  return (
    <main className="page home">
      <section className="hero">
        <span className="tag brand">Built for Nigeria</span>
        <h1>Know how urgent your symptoms are, in minutes</h1>
        <p>Answer a few questions in your own language and get clear advice on what to do next. Free and private.</p>
        <div className="stack">
          <button className="btn primary" onClick={() => go("check")}>
            <ChatCircleDots size={22} weight="fill" aria-hidden="true" /> Check my symptoms
          </button>
          <EmergencyNumber className="btn">Emergency? Call 112</EmergencyNumber>
        </div>
      </section>

      <Recent />

      <section className="section" aria-labelledby="how">
        <h2 id="how">How it works</h2>
        <ol className="steps">
          {STEPS.map((s, i) => (
            <li key={i}>
              <span className="step-n">{i + 1}</span>
              <div><h3>{s.t}</h3><p>{s.d}</p></div>
            </li>
          ))}
        </ol>
      </section>

      <section className="section" style={{ paddingTop: 0 }} aria-label="Features">
        <div className="features">
          {FEATURES.map((f, i) => (
            <div className="card feature" key={i}>
              <span className="ic"><f.Icon size={22} aria-hidden="true" /></span>
              <div><h3>{f.t}</h3><p>{f.d}</p></div>
            </div>
          ))}
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="soft" style={{ padding: 20, display: "flex", gap: 14, alignItems: "center" }}>
          <ShieldCheck size={30} color="var(--brand)" aria-hidden="true" style={{ flex: "none" }} />
          <p style={{ fontSize: 15.5, color: "var(--ink-2)" }}>
            <strong style={{ color: "var(--ink)" }}>WhatsApp triage is coming soon.</strong> For now, use the web version here. We never ask for your name or phone number.
          </p>
        </div>
        <button className="btn" style={{ marginTop: 14 }} onClick={() => go("dashboard")}>
          <MapTrifold size={20} aria-hidden="true" /> View the outbreak dashboard
        </button>
      </section>

      <footer className="footer">
        <strong>MedFirst AI by Evotekra Digital Limited</strong>
        Powered by Claude (Anthropic)
        <div style={{ marginTop: 8 }}><Phone size={14} style={{ verticalAlign: "-2px" }} aria-hidden="true" /> Guidance only. Not a substitute for a health professional.</div>
      </footer>
    </main>
  );
}
