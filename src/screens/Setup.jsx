import { useState } from "react";
import { User, Heart, UsersThree, CaretRight, MapPin } from "@phosphor-icons/react";
import { AGE_OPTIONS, LANG_OPTIONS } from "../data.js";
import { STATES } from "../lib/geo.js";
import { BackButton } from "../components.jsx";

const WHO = [
  { id: "myself", label: "Myself", desc: "I am not feeling well", Icon: User },
  { id: "child", label: "My child", desc: "My child is unwell", Icon: Heart },
  { id: "other", label: "Someone else", desc: "A family member or friend", Icon: UsersThree },
];

const SORTED = [...STATES].sort((a, b) => a.name.localeCompare(b.name));
const STEPS = 4;

export default function Setup({ onDone, onExit }) {
  const [who, setWho] = useState(null);
  const [age, setAge] = useState(null);
  const [lang, setLang] = useState(null);
  const step = who === null ? 0 : age === null ? 1 : lang === null ? 2 : 3;

  const back = () => {
    if (step === 3) setLang(null);
    else if (step === 2) setAge(null);
    else if (step === 1) setWho(null);
    else onExit();
  };

  const ages = who === "child" ? AGE_OPTIONS.child : who === "other" ? [...AGE_OPTIONS.child, ...AGE_OPTIONS.adult] : AGE_OPTIONS.adult;
  const ageTitle = who === "myself" ? "Your age" : who === "child" ? "Your child's age" : "Their age";
  const finish = (state) => onDone({ who, age, lang, state });

  return (
    <main className="page flow">
      <div className="flow-head">
        <BackButton onClick={back} />
        <span style={{ color: "var(--ink-3)", fontSize: 15 }}>Step {step + 1} of {STEPS}</span>
      </div>
      <div className="progress" aria-hidden="true">
        {Array.from({ length: STEPS }, (_, i) => <i key={i} className={i < step ? "done" : i === step ? "now" : ""} />)}
      </div>

      {step === 0 && (
        <section>
          <h2>Who needs help?</h2>
          <p className="sub">This helps us ask the right questions.</p>
          <div className="stack">
            {WHO.map((o) => (
              <button key={o.id} className="opt" onClick={() => setWho(o.id)}>
                <span className="ic"><o.Icon size={24} aria-hidden="true" /></span>
                <span>{o.label}<small>{o.desc}</small></span>
                <CaretRight className="go" size={20} aria-hidden="true" />
              </button>
            ))}
          </div>
        </section>
      )}

      {step === 1 && (
        <section>
          <h2>{ageTitle}</h2>
          <p className="sub">Age changes which warning signs matter most.</p>
          <div className="stack">
            {ages.map((a) => (
              <button key={a} className="opt" onClick={() => setAge(a)}>
                {a}<CaretRight className="go" size={20} aria-hidden="true" />
              </button>
            ))}
          </div>
        </section>
      )}

      {step === 2 && (
        <section>
          <h2>Choose your language</h2>
          <p className="sub">We will reply in the language you pick.</p>
          <div className="grid2">
            {LANG_OPTIONS.map((l) => (
              <button key={l.id} className="opt" style={{ flexDirection: "column", alignItems: "flex-start", gap: 2 }} onClick={() => setLang(l.id)}>
                {l.label}<small>{l.note}</small>
              </button>
            ))}
          </div>
        </section>
      )}

      {step === 3 && (
        <section>
          <h2>Which state are you in?</h2>
          <p className="sub">Optional. It helps health teams spot outbreaks early. We only use the state, never your exact location, and never your name.</p>
          <label className="sr-only" htmlFor="state">State</label>
          <div className="select-wrap">
            <MapPin size={22} aria-hidden="true" />
            <select id="state" className="select" defaultValue="" onChange={(e) => e.target.value && finish(e.target.value)}>
              <option value="" disabled>Choose your state</option>
              {SORTED.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}
            </select>
          </div>
          <button className="btn" style={{ marginTop: 14 }} onClick={() => finish(null)}>Skip and start my check</button>
        </section>
      )}
    </main>
  );
}
