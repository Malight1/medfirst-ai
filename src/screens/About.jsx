import { ShieldCheck, Siren, Lock, MapTrifold, Stethoscope, Phone, Translate, ChatCircleDots, WifiSlash, Microphone, WhatsappLogo } from "@phosphor-icons/react";

const BLOCKS = [
  { Icon: Translate, t: "Speaks your language", d: "People describe symptoms in English, Pidgin, Yoruba, Hausa or Igbo, and get replies in the same language." },
  { Icon: Stethoscope, t: "Asks like a nurse would", d: "Up to three short rounds of questions, adjusted for who is unwell and their age, then a clear answer: emergency, urgent or self-care." },
  { Icon: Siren, t: "Emergencies never wait", d: "Danger signs such as chest pain, trouble breathing or heavy bleeding skip the questions and go straight to a call 112 screen. This check runs on the phone and again on the server, before any AI is involved." },
  { Icon: WifiSlash, t: "Works with no signal", d: "The danger-signs page, the call 112 button and the emergency screen keep working offline once the app has loaded." },
  { Icon: Microphone, t: "Type, speak or listen", d: "People can speak their symptoms and have replies read aloud, where their phone supports the language." },
  { Icon: WhatsappLogo, t: "Also on WhatsApp", d: "The same assessment runs in a WhatsApp chat, for people who do not open websites." },
  { Icon: MapTrifold, t: "Spots outbreaks early", d: "Anonymous results from many people are grouped and compared with the usual level, so a cluster of illness in one area shows up days before reports reach the health office." },
];

const LIMITS = [
  "It gives guidance on urgency. It never gives a diagnosis and never prescribes medicine beyond paracetamol and oral rehydration.",
  "When the answer could go two ways, it picks the more urgent one.",
  "If the service is down, the app says so and points to 112. It never makes up an answer.",
  "Outbreak signals are early warnings for health officers to investigate, not confirmed outbreaks.",
];

export default function About({ go }) {
  return (
    <main className="page home about">
      <section className="hero" style={{ paddingBottom: 12 }}>
        <span className="tag brand">About MedFirst AI</span>
        <h1>Care advice in your language, and an early warning for your community</h1>
        <p>Many Nigerians decide whether to seek care by guessing, asking a neighbour, or waiting until it is too late. MedFirst AI helps them decide in minutes, and gives health teams a live view of what is spreading.</p>
      </section>

      <section className="section" aria-label="What it does">
        <div className="features">
          {BLOCKS.map((b) => (
            <div className="card feature" key={b.t}>
              <span className="ic"><b.Icon size={22} aria-hidden="true" /></span>
              <div><h3>{b.t}</h3><p>{b.d}</p></div>
            </div>
          ))}
        </div>
      </section>

      <section className="section" style={{ paddingTop: 4 }}>
        <h2><ShieldCheck size={22} style={{ verticalAlign: "-4px", marginRight: 8, color: "var(--brand)" }} aria-hidden="true" />Built to be safe</h2>
        <ul className="plain-list">{LIMITS.map((l) => <li key={l}>{l}</li>)}</ul>
      </section>

      <section className="section" style={{ paddingTop: 4 }}>
        <h2><Lock size={22} style={{ verticalAlign: "-4px", marginRight: 8, color: "var(--brand)" }} aria-hidden="true" />Your privacy</h2>
        <ul className="plain-list">
          <li>We never ask for your name, phone number or address.</li>
          <li>Choosing a state is optional. If you do, only the state is used, never your exact location.</li>
          <li>Past checks are kept only on your own device. You can clear them from the home page.</li>
          <li>Sharing a result with health teams is your choice, and is on by default only when you pick a state. It sends the state, symptom group, urgency, age band and language. No name, no phone number, no exact time or place.</li>
          <li>Health officers must sign in. Small numbers are hidden so no one can be picked out.</li>
          <li>On WhatsApp we keep a scrambled code, not your phone number.</li>
        </ul>
      </section>

      <section className="section" style={{ paddingTop: 4 }}>
        <h2><Phone size={22} style={{ verticalAlign: "-4px", marginRight: 8, color: "var(--brand)" }} aria-hidden="true" />Numbers to know</h2>
        <div className="card pad">
          <p style={{ fontSize: 16 }}><strong>112</strong> is the national emergency number. Call it for any life-threatening problem.</p>
          <p style={{ fontSize: 16, marginTop: 8 }}><strong>0800 9700 0010</strong> is the NCDC toll-free line for disease outbreaks and health advice.</p>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 4 }}>
        <div className="stack">
          <button className="btn primary" onClick={() => go("check")}><ChatCircleDots size={22} weight="fill" aria-hidden="true" /> Check my symptoms</button>
          <button className="btn" onClick={() => go("dashboard")}><MapTrifold size={20} aria-hidden="true" /> See the outbreak dashboard</button>
        </div>
      </section>

      <footer className="footer">
        <strong>MedFirst AI by Evotekra Digital Limited</strong>
        Powered by Claude (Anthropic)
        <div style={{ marginTop: 8 }}>Guidance only. Not a substitute for a health professional.</div>
      </footer>
    </main>
  );
}
