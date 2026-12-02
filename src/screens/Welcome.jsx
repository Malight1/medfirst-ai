import { useState } from "react";
import { ChatCircleDots, ShieldCheck, MapTrifold, ArrowRight } from "@phosphor-icons/react";

const SLIDES = [
  { Icon: ChatCircleDots, title: "Say how you feel", text: "Type your symptoms in English, Pidgin, Yoruba, Hausa or Igbo. Write the way you speak." },
  { Icon: ShieldCheck, title: "Find out how urgent it is", text: "We ask a few simple questions, then tell you if it is an emergency, urgent, or fine to manage at home." },
  { Icon: MapTrifold, title: "Help protect your community", text: "Anonymous results help health teams spot disease outbreaks early. We never ask for your name." },
];

export default function Welcome({ onDone }) {
  const [i, setI] = useState(0);
  const s = SLIDES[i];
  const last = i === SLIDES.length - 1;
  return (
    <main className="page welcome">
      <div className="welcome-body" key={i}>
        <div className="welcome-icon"><s.Icon size={44} weight="regular" aria-hidden="true" /></div>
        <h1>{s.title}</h1>
        <p>{s.text}</p>
      </div>
      <div className="dots" role="img" aria-label={`Step ${i + 1} of ${SLIDES.length}`}>
        {SLIDES.map((_, n) => <span key={n} className={`dot ${n === i ? "on" : ""}`} />)}
      </div>
      {last ? (
        <button className="btn primary" onClick={onDone}>Get started <ArrowRight size={20} weight="bold" aria-hidden="true" /></button>
      ) : (
        <div className="row">
          <button className="btn ghost" style={{ width: "auto" }} onClick={onDone}>Skip</button>
          <button className="btn primary" onClick={() => setI(i + 1)}>Next <ArrowRight size={20} weight="bold" aria-hidden="true" /></button>
        </div>
      )}
    </main>
  );
}
