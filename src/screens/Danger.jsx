import { Siren, Baby, FirstAidKit, Phone } from "@phosphor-icons/react";
import { EmergencyNumber } from "../components.jsx";

const ADULT = [
  "Chest pain, pressure or tightness, especially with sweating or pain spreading to the arm or jaw",
  "Trouble breathing, or lips turning blue",
  "Face drooping, arm weakness or slurred speech (a possible stroke)",
  "A seizure (fit), or being unconscious or very hard to wake",
  "Heavy bleeding that does not stop after 10 minutes of firm pressure",
  "Bleeding in pregnancy, or vomiting or coughing blood",
  "A snake bite, poisoning, or swallowing something harmful",
  "Swelling of the face, lips or throat, or a severe allergic reaction",
  "Thoughts of harming yourself",
];
const CHILD = [
  "A baby under 3 months with a fever",
  "Cannot drink or breastfeed, or vomits everything",
  "Very sleepy, floppy or hard to wake",
  "A fit (seizure)",
  "Fast or difficult breathing, or the chest pulling in",
  "A stiff neck, or a rash that does not fade when pressed",
  "Dehydration: sunken eyes, no urine for 8 hours, very dry mouth",
  "Blood in vomit or stool",
];
const WAIT = [
  "Stay with the person. Do not leave them alone.",
  "Keep them sitting or lying down. Do not let them walk about.",
  "Do not give food, drink or traditional mixtures unless a health worker says so.",
  "For heavy bleeding, press firmly with a clean cloth and keep pressing.",
  "For a seizure, move hard objects away, turn the person onto their side, and put nothing in their mouth.",
  "Bring any medicines the person takes.",
];

export default function Danger() {
  return (
    <main className="page home">
      <section className="hero" style={{ paddingBottom: 12 }}>
        <span className="tag red"><Siren size={16} weight="fill" aria-hidden="true" /> Danger signs</span>
        <h1 style={{ fontSize: 30 }}>When to get help at once</h1>
        <p className="muted-p" style={{ fontSize: 17, marginTop: 8 }}>This page works with no internet. If you see any of these signs, call 112 or go to the nearest hospital now. Do not wait.</p>
        <div className="stack" style={{ marginTop: 18 }}><EmergencyNumber className="btn danger">Call 112 now</EmergencyNumber></div>
      </section>

      <section className="section" style={{ paddingTop: 8 }}>
        <h2><Siren size={22} style={{ verticalAlign: "-4px", marginRight: 8, color: "var(--red)" }} aria-hidden="true" />Adults and older children</h2>
        <ul className="plain-list danger-list">{ADULT.map((x) => <li key={x}>{x}</li>)}</ul>
      </section>

      <section className="section" style={{ paddingTop: 8 }}>
        <h2><Baby size={22} style={{ verticalAlign: "-4px", marginRight: 8, color: "var(--red)" }} aria-hidden="true" />Babies and young children</h2>
        <ul className="plain-list danger-list">{CHILD.map((x) => <li key={x}>{x}</li>)}</ul>
      </section>

      <section className="section" style={{ paddingTop: 8 }}>
        <h2><FirstAidKit size={22} style={{ verticalAlign: "-4px", marginRight: 8, color: "var(--brand)" }} aria-hidden="true" />While you wait for help</h2>
        <ul className="plain-list">{WAIT.map((x) => <li key={x}>{x}</li>)}</ul>
      </section>

      <p className="soft note-box"><Phone size={18} aria-hidden="true" style={{ flex: "none", marginTop: 2 }} /> This is general guidance, not a diagnosis. It does not replace a health worker.</p>
    </main>
  );
}
