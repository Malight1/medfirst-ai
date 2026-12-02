import {
  Pulse, ArrowRight, CaretLeft, Phone, Siren, Warning, CheckCircle, MapPin, WhatsappLogo,
  ArrowCounterClockwise, FirstAidKit, Check,
} from "@phosphor-icons/react";

export const ICON = { weight: "regular", size: 22 };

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
  return (
    <header className="topbar">
      <div className="page wide topbar-in">
        <a className="brand" href="#home" onClick={(e) => { e.preventDefault(); go("home"); }} aria-label="MedFirst AI home">
          <Logo /> MedFirst AI
        </a>
        <nav className="topnav" aria-label="Main">
          {[["check", "Check symptoms"], ["dashboard", "Dashboard"], ["about", "About"]].map(([r, t]) => (
            <a key={r} className={`navlink ${r === "check" ? "hide-sm" : ""}`} href={`#${r}`} aria-current={route === r ? "page" : undefined}
              onClick={(e) => { e.preventDefault(); go(r); }}>{t}</a>
          ))}
        </nav>
      </div>
    </header>
  );
}

export function EmergencyNumber({ className = "btn danger", children }) {
  return (
    <a className={className} href="tel:112">
      <Phone size={22} weight="fill" />
      {children || "Emergency: call 112"}
    </a>
  );
}

export function EmergencySheet({ result, who, onClose }) {
  const forOther = who !== "myself";
  return (
    <div className="sos" role="alertdialog" aria-modal="true" aria-labelledby="sos-title">
      <div className="sos-in">
        <Siren size={56} weight="fill" aria-hidden="true" />
        <div>
          <h1 id="sos-title">{result.headline}</h1>
          <p style={{ marginTop: 10 }}>
            {forOther
              ? "This person needs medical help right now. Do not wait."
              : "You need medical help right now. Do not wait."}
          </p>
        </div>
        <a className="sos-call" href="tel:112">
          <Phone size={26} weight="fill" aria-hidden="true" /> Call 112 now
        </a>
        <p style={{ fontSize: 15, opacity: 0.9, marginTop: -8, textAlign: "center" }}>
          Emergency number in Nigeria: <strong>112</strong>
        </p>
        <div className="sos-box">
          <h2>While you wait for help</h2>
          <ul>{result.actions.map((a, i) => <li key={i}>{a}</li>)}</ul>
        </div>
        <button className="link" onClick={onClose} autoFocus>See full assessment</button>
      </div>
    </div>
  );
}

export function ShareText(result) {
  const t = TIERS[result.tier];
  return [
    `MedFirst AI assessment (guidance only, not a diagnosis)`,
    `${t.label.toUpperCase()}: ${result.headline}`,
    result.summary,
    "",
    "What to do:",
    ...result.actions.map((a, i) => `${i + 1}. ${a}`),
    ...(result.watch_for.length ? ["", "Go to hospital at once if:", ...result.watch_for.map((w) => `- ${w}`)] : []),
  ].join("\n");
}

export function ResultCard({ result, onNew }) {
  const t = TIERS[result.tier];
  const isEmergency = result.tier === "emergency";
  return (
    <section className="result" style={{ "--tc": t.color, "--tb": t.bg }} aria-label="Assessment">
      <div className="result-top">
        <span className={`tag ${t.tag}`}><t.Icon size={16} weight="fill" aria-hidden="true" /> {t.label.toUpperCase()}</span>
        <h3>{result.headline}</h3>
      </div>
      <div className="result-body">
        {result.summary && <p>{result.summary}</p>}
        <div>
          <h4>What to do</h4>
          <ol>{result.actions.map((a, i) => <li key={i}><span className="n">{i + 1}</span><span>{a}</span></li>)}</ol>
        </div>
        {result.ask_doctor_about?.length > 0 && (
          <div>
            <h4>A doctor may check for</h4>
            <div className="chips">{result.ask_doctor_about.map((c, i) => <span key={i} className="tag brand" style={{ fontSize: 14, padding: "6px 12px", fontWeight: 600 }}>{c}</span>)}</div>
          </div>
        )}
        {result.watch_for.length > 0 && (
          <div>
            <h4>Go to hospital at once if</h4>
            <ul>{result.watch_for.map((w, i) => <li key={i}><Warning size={18} weight="fill" aria-hidden="true" /><span>{w}</span></li>)}</ul>
          </div>
        )}
      </div>
      <div className="result-actions">
        {isEmergency && <EmergencyNumber>Call 112 now</EmergencyNumber>}
        <div className="result-actions two">
          <a className="btn primary sm" style={{ width: "100%" }} target="_blank" rel="noopener noreferrer"
            href="https://www.google.com/maps/search/?api=1&query=hospital%20near%20me">
            <MapPin size={20} aria-hidden="true" /> Find a clinic
          </a>
          <a className="btn sm" style={{ width: "100%" }} target="_blank" rel="noopener noreferrer"
            href={`https://wa.me/?text=${encodeURIComponent(ShareText(result))}`}>
            <WhatsappLogo size={20} aria-hidden="true" /> Share
          </a>
        </div>
        {onNew && <button className="btn ghost" onClick={onNew}><ArrowCounterClockwise size={20} aria-hidden="true" /> Start a new check</button>}
      </div>
      <p className="fineprint">This is guidance, not a diagnosis. A health worker can examine you and run tests. If you feel worse at any time, seek care.</p>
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

export { ArrowRight, FirstAidKit, Check };
