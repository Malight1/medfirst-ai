import { useState } from "react";
import { User, Heart, UsersThree, CaretRight, MapPin } from "@phosphor-icons/react";
import { AGE_OPTIONS } from "../data.js";
import { STATES } from "../lib/geo.js";
import { UI_LANGS, LANG_LABEL, t as translate } from "../i18n/strings.js";
import { useI18n, storedLang } from "../i18n/index.jsx";
import { BackButton } from "../components.jsx";

const SORTED = [...STATES].sort((a, b) => a.name.localeCompare(b.name));
const WHO = [
  { id: "myself", Icon: User }, { id: "child", Icon: Heart }, { id: "other", Icon: UsersThree },
];

export default function Setup({ onDone, onExit }) {
  const { t, lang, setLang, age: ageText } = useI18n();
  const [needLang] = useState(() => !storedLang());
  const [langDone, setLangDone] = useState(!needLang);
  const [who, setWho] = useState(null);
  const [age, setAge] = useState(null);
  const [state, setState] = useState("");
  const [share, setShare] = useState(true);

  const total = needLang ? 4 : 3;
  const step = !langDone ? 0 : (needLang ? 1 : 0) + (who === null ? 0 : age === null ? 1 : 2);

  const back = () => {
    if (age !== null) setAge(null);
    else if (who !== null) setWho(null);
    else if (needLang && langDone) setLangDone(false);
    else onExit();
  };

  const ages = who === "child" ? AGE_OPTIONS.child : who === "other" ? [...AGE_OPTIONS.child, ...AGE_OPTIONS.adult] : AGE_OPTIONS.adult;
  const ageTitle = who === "myself" ? t("setup.ageSelf") : who === "child" ? t("setup.ageChild") : t("setup.ageOther");
  const finish = (withState) => {
    if (withState) { try { localStorage.setItem("mf_state", state); } catch { /* blocked */ } }
    onDone({ who, age, lang, state: withState ? state : null, share: withState && share });
  };

  return (
    <main className="page flow">
      <div className="flow-head">
        <BackButton onClick={back} label={t("chat.leave")} />
        <span style={{ color: "var(--ink-3)", fontSize: 15 }}>{t("setup.step", { n: step + 1, total })}</span>
      </div>
      <div className="progress" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => <i key={i} className={i < step ? "done" : i === step ? "now" : ""} />)}
      </div>

      {!langDone && (
        <section>
          <h2>{t("setup.langTitle")}</h2>
          <p className="sub">{t("setup.langSub")}</p>
          <div className="grid2">
            {UI_LANGS.map((l) => (
              <button key={l} className="opt" lang={{ English: "en", Pidgin: "pcm", Yoruba: "yo", Hausa: "ha", Igbo: "ig" }[l]}
                style={{ flexDirection: "column", alignItems: "flex-start", gap: 2 }}
                onClick={() => { setLang(l); setLangDone(true); }}>
                {LANG_LABEL[l]}<small>{translate(l, "home.check")}</small>
              </button>
            ))}
          </div>
        </section>
      )}

      {langDone && who === null && (
        <section>
          <h2>{t("setup.whoTitle")}</h2>
          <p className="sub">{t("setup.whoSub")}</p>
          <div className="stack">
            {WHO.map((o) => (
              <button key={o.id} className="opt" onClick={() => setWho(o.id)}>
                <span className="ic"><o.Icon size={24} aria-hidden="true" /></span>
                <span>{t(`who.${o.id}`)}<small>{t(`who.${o.id}.d`)}</small></span>
                <CaretRight className="go" size={20} aria-hidden="true" />
              </button>
            ))}
          </div>
        </section>
      )}

      {langDone && who !== null && age === null && (
        <section>
          <h2>{ageTitle}</h2>
          <p className="sub">{t("setup.ageSub")}</p>
          <div className="stack">
            {ages.map((a) => (
              <button key={a} className="opt" onClick={() => setAge(a)}>
                {ageText(a)}<CaretRight className="go" size={20} aria-hidden="true" />
              </button>
            ))}
          </div>
        </section>
      )}

      {langDone && age !== null && (
        <section>
          <h2>{t("setup.stateTitle")}</h2>
          <p className="sub">{t("setup.stateSub")}</p>
          <label className="sr-only" htmlFor="state">{t("setup.stateTitle")}</label>
          <div className="select-wrap">
            <MapPin size={22} aria-hidden="true" />
            <select id="state" className="select" value={state} onChange={(e) => setState(e.target.value)}>
              <option value="" disabled>{t("setup.stateChoose")}</option>
              {SORTED.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}
            </select>
          </div>
          <label className="check-row" style={{ opacity: state ? 1 : 0.5 }}>
            <input type="checkbox" checked={share} disabled={!state} onChange={(e) => setShare(e.target.checked)} />
            <span>{t("setup.share")}</span>
          </label>
          <div className="stack" style={{ marginTop: 14 }}>
            <button className="btn primary" disabled={!state} onClick={() => finish(true)}>{t("home.check")}</button>
            <button className="btn" onClick={() => finish(false)}>{t("setup.skip")}</button>
          </div>
        </section>
      )}
    </main>
  );
}
