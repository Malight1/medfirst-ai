import { useState } from "react";
import {
  ChatCircleDots, Globe, WhatsappLogo, Siren, FileText, ShieldCheck, Phone, MapTrifold, ClockCounterClockwise, X, Trash, Translate, FirstAidKit, Hospital,
} from "@phosphor-icons/react";
import { EmergencyNumber, ResultCard, TIERS } from "../components.jsx";
import { loadHistory, clearLocal } from "../lib/store.js";
import { useI18n } from "../i18n/index.jsx";
import { UI_LANGS, LANG_LABEL } from "../i18n/strings.js";

const WHO_KEY = { myself: "who.myself", child: "who.child", other: "who.other" };
const when = (t) => new Date(t).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const WA = (import.meta.env.VITE_WHATSAPP_NUMBER || "").replace(/\D/g, "");

const STEPS = [
  { t: "Tell us who needs help", d: "Yourself, your child, or someone else. We adjust the questions to fit." },
  { t: "Describe the symptoms", d: "Type or speak in the language you are most comfortable with." },
  { t: "Get your urgency level", d: "Emergency, urgent or self-care, with clear next steps and a hospital finder." },
];

const FEATURES = [
  { Icon: Globe, t: "Five languages", d: "English, Pidgin, Yoruba, Hausa and Igbo." },
  { Icon: Siren, t: "Emergency mode", d: "Clear danger signs go straight to a call 112 screen." },
  { Icon: WhatsappLogo, t: "Share with family", d: "Send your result to a relative on WhatsApp in one tap." },
  { Icon: FileText, t: "Outbreak reports", d: "Anonymous results help health teams see clusters early." },
];

function Recent() {
  const { t } = useI18n();
  const [items, setItems] = useState(loadHistory);
  const [open, setOpen] = useState(null);
  if (!items.length) return null;
  return (
    <section className="section" style={{ paddingTop: 0 }} aria-labelledby="recent">
      <h2 id="recent" style={{ display: "flex", alignItems: "center", gap: 8 }}><ClockCounterClockwise size={22} aria-hidden="true" /> {t("home.recent")}</h2>
      <div className="stack">
        {items.slice(0, 3).map((h) => {
          const tr = TIERS[h.tier];
          return (
            <button key={h.id} className="opt" onClick={() => setOpen(h)}>
              <span className="ic" style={{ background: tr.bg, color: tr.color }}><tr.Icon size={24} weight="fill" aria-hidden="true" /></span>
              <span>{h.headline}<small>{t(WHO_KEY[h.who])} · {when(h.t)}</small></span>
            </button>
          );
        })}
      </div>
      <button className="btn ghost sm" style={{ marginTop: 10 }} onClick={() => { clearLocal(); setItems([]); }}><Trash size={18} aria-hidden="true" /> {t("home.clear")}</button>
      {open && (
        <div className="sheet" role="dialog" aria-modal="true" aria-label="Saved result">
          <div className="sheet-in">
            <button className="iconbtn sheet-x" onClick={() => setOpen(null)} aria-label="Close"><X size={22} aria-hidden="true" /></button>
            <ResultCard result={open.result} speakLang={open.lang} />
          </div>
        </div>
      )}
    </section>
  );
}

export default function Home({ go }) {
  const { t, lang, setLang } = useI18n();
  return (
    <main className="page home">
      <section className="hero">
        <div className="hero-top">
          <span className="tag brand">{t("home.tag")}</span>
          <label className="lang-pick">
            <Translate size={18} aria-hidden="true" />
            <span className="sr-only">{t("home.language")}</span>
            <select value={lang} onChange={(e) => setLang(e.target.value)} aria-label={t("home.language")}>
              {UI_LANGS.map((l) => <option key={l} value={l}>{LANG_LABEL[l]}</option>)}
            </select>
          </label>
        </div>
        <h1>{t("home.title")}</h1>
        <p>{t("home.lead")}</p>
        <div className="stack">
          <button className="btn primary" onClick={() => go("check")}>
            <ChatCircleDots size={22} weight="fill" aria-hidden="true" /> {t("home.check")}
          </button>
          <EmergencyNumber className="btn">{t("home.emergency")}</EmergencyNumber>
          <div className="row">
            <button className="btn" onClick={() => go("danger")}><FirstAidKit size={20} aria-hidden="true" /> {t("home.danger")}</button>
          </div>
          <button className="btn" onClick={() => go("clinics")}><Hospital size={20} aria-hidden="true" /> {t("home.clinics")}</button>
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
        {WA ? (
          <a className="btn" target="_blank" rel="noopener noreferrer" href={`https://wa.me/${WA}?text=Hi`}>
            <WhatsappLogo size={22} weight="fill" color="#1baf7a" aria-hidden="true" /> Check on WhatsApp
          </a>
        ) : (
          <div className="soft" style={{ padding: 20, display: "flex", gap: 14, alignItems: "center" }}>
            <ShieldCheck size={30} color="var(--brand)" aria-hidden="true" style={{ flex: "none" }} />
            <p style={{ fontSize: 15.5, color: "var(--ink-2)" }}>
              <strong style={{ color: "var(--ink)" }}>WhatsApp triage is coming soon.</strong> For now, use the web version here. We never ask for your name or phone number.
            </p>
          </div>
        )}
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
