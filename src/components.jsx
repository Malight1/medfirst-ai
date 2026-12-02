import { useState } from "react";
import {
  Pulse, Phone, Siren, Warning, CheckCircle, MapPin, WhatsappLogo, ArrowCounterClockwise, SpeakerHigh, Stop, CaretLeft,
} from "@phosphor-icons/react";
import { useI18n } from "./i18n/index.jsx";
import { useCanSpeak, speak, stopSpeaking } from "./lib/speech.js";

export const TIERS = {
  emergency: { label: "Emergency", tag: "red", color: "var(--red)", bg: "var(--red-soft)", Icon: Siren },
  urgent: { label: "Urgent", tag: "amber", color: "var(--amber)", bg: "var(--amber-soft)", Icon: Warning },
  self_care: { label: "Self-care", tag: "green", color: "var(--green)", bg: "var(--green-soft)", Icon: CheckCircle },
};

export function Logo({ size = 34 }) {
  return (
    <span className="brand-mark" style={{ width: size, height: size }} aria-hidden="true">
      <Pulse size={size * 0.6} weight="bold" />
    </span>
  );
}

export function TopBar({ route, go }) {
  const { t } = useI18n();
  const links = [["check", t("nav.check"), true], ["clinics", t("nav.clinics"), true], ["dashboard", t("nav.dashboard"), false], ["about", t("nav.about"), false]];
  return (
    <header className="topbar">
      <div className="page wide topbar-in">
        <a className="brand" href="#home" onClick={(e) => { e.preventDefault(); go("home"); }} aria-label="MedFirst AI home">
          <Logo /> <span className="brand-name">MedFirst AI</span>
        </a>
        <nav className="topnav" aria-label="Main">
          {links.map(([r, label, hide]) => (
            <a key={r} className={`navlink ${hide ? "hide-sm" : ""}`} href={`#${r}`} aria-current={route === r ? "page" : undefined}
              onClick={(e) => { e.preventDefault(); go(r); }}>{label}</a>
          ))}
        </nav>
      </div>
    </header>
  );
}

export function EmergencyNumber({ className = "btn danger", children }) {
  const { t } = useI18n();
  return (
    <a className={className} href="tel:112">
      <Phone size={22} weight="fill" />
      {children || t("home.emergency")}
    </a>
  );
}

export function EmergencySheet({ result, who, onClose }) {
  const { t } = useI18n();
  return (
    <div className="sos" role="alertdialog" aria-modal="true" aria-labelledby="sos-title">
      <div className="sos-in">
        <Siren size={56} weight="fill" aria-hidden="true" />
        <div>
          <h1 id="sos-title">{result.headline}</h1>
          <p style={{ marginTop: 10 }}>{who === "myself" ? t("sos.self") : t("sos.other")}</p>
        </div>
        <a className="sos-call" href="tel:112">
          <Phone size={26} weight="fill" aria-hidden="true" /> {t("sos.call")}
        </a>
        <p style={{ fontSize: 15, opacity: 0.9, marginTop: -8, textAlign: "center" }}>{t("sos.number")}</p>
        <div className="sos-box">
          <h2>{t("sos.while")}</h2>
          <ul>{result.actions.map((a, i) => <li key={i}>{a}</li>)}</ul>
        </div>
        <button className="link" onClick={onClose} autoFocus>{t("sos.full")}</button>
      </div>
    </div>
  );
}

export function shareText(result, t) {
  return [
    "MedFirst AI",
    `${t(`tier.${result.tier}`)}: ${result.headline}`,
    result.summary,
    "",
    `${t("res.what")}:`,
    ...result.actions.map((a, i) => `${i + 1}. ${a}`),
    ...(result.watch_for?.length ? ["", `${t("res.watch")}:`, ...result.watch_for.map((w) => `- ${w}`)] : []),
    "",
    t("res.fine"),
  ].join("\n");
}

export function ResultCard({ result, speakLang }) {
  const { t, lang } = useI18n();
  const L = speakLang || lang;
  const tr = TIERS[result.tier];
  const canSpeak = useCanSpeak(L);
  const [reading, setReading] = useState(false);

  const read = () => {
    if (reading) { stopSpeaking(); setReading(false); return; }
    const text = [result.headline, result.summary, ...result.actions, ...(result.watch_for || [])].filter(Boolean).join(". ");
    setReading(true);
    speak(text, L, () => setReading(false));
  };

  return (
    <section className="result" style={{ "--tc": tr.color, "--tb": tr.bg }} aria-label="Assessment">
      <div className="result-top">
        <span className={`tag ${tr.tag}`}><tr.Icon size={16} weight="fill" aria-hidden="true" /> {t(`tier.${result.tier}`)}</span>
        <h3>{result.headline}</h3>
        {canSpeak && (
          <button className="btn sm" style={{ marginTop: 12, background: "#fff" }} onClick={read} aria-pressed={reading}>
            {reading ? <Stop size={18} weight="fill" aria-hidden="true" /> : <SpeakerHigh size={18} aria-hidden="true" />}
            {reading ? t("res.stop") : t("res.listen")}
          </button>
        )}
      </div>
      <div className="result-body">
        {result.summary && <p>{result.summary}</p>}
        <div>
          <h4>{t("res.what")}</h4>
          <ol>{result.actions.map((a, i) => <li key={i}><span className="n">{i + 1}</span><span>{a}</span></li>)}</ol>
        </div>
        {result.ask_doctor_about?.length > 0 && (
          <div>
            <h4>{t("res.doctor")}</h4>
            <div className="chips">{result.ask_doctor_about.map((c, i) => <span key={i} className="tag brand" style={{ fontSize: 14, padding: "6px 12px", fontWeight: 600 }}>{c}</span>)}</div>
          </div>
        )}
        {result.watch_for?.length > 0 && (
          <div>
            <h4>{t("res.watch")}</h4>
            <ul>{result.watch_for.map((w, i) => <li key={i}><Warning size={18} weight="fill" aria-hidden="true" /><span>{w}</span></li>)}</ul>
          </div>
        )}
      </div>
      <div className="result-actions">
        {result.tier === "emergency" && <EmergencyNumber>{t("res.call")}</EmergencyNumber>}
        <div className="result-actions two">
          <a className="btn primary sm" style={{ width: "100%" }} href="#clinics">
            <MapPin size={20} aria-hidden="true" /> {t("res.clinic")}
          </a>
          <a className="btn sm" style={{ width: "100%" }} target="_blank" rel="noopener noreferrer"
            href={`https://wa.me/?text=${encodeURIComponent(shareText(result, t))}`}>
            <WhatsappLogo size={20} aria-hidden="true" /> {t("res.share")}
          </a>
        </div>
      </div>
      <p className="fineprint">{t("res.fine")}</p>
    </section>
  );
}

export function BackButton({ onClick, label = "Back" }) {
  return (
    <button className="iconbtn" onClick={onClick} aria-label={label}>
      <CaretLeft size={24} weight="bold" aria-hidden="true" />
    </button>
  );
}

export { ArrowCounterClockwise };
