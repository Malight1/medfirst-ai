import { useMemo, useState } from "react";
import { MapPin, Hospital, ArrowSquareOut, Siren, Info } from "@phosphor-icons/react";
import { STATES, STATE_BY_CODE } from "../lib/geo.js";
import { FACILITIES, MAPS_NEAR_ME, mapsLink } from "../data/facilities.js";
import { useI18n } from "../i18n/index.jsx";

const SORTED = [...STATES].sort((a, b) => a.name.localeCompare(b.name));
const saved = () => { try { return localStorage.getItem("mf_state") || ""; } catch { return ""; } };

export default function Clinics() {
  const { t } = useI18n();
  const [code, setCode] = useState(saved);
  const list = useMemo(() => FACILITIES.filter((f) => f.state === code), [code]);
  const stateName = code ? STATE_BY_CODE[code].name : "";

  return (
    <main className="page home">
      <section className="hero" style={{ paddingBottom: 12 }}>
        <span className="tag brand"><Hospital size={16} weight="fill" aria-hidden="true" /> {t("nav.clinics")}</span>
        <h1 style={{ fontSize: 30 }}>{t("home.clinics")}</h1>
        <p className="muted-p" style={{ fontSize: 17, marginTop: 8 }}>Choose your state to see major public hospitals with an emergency unit. In an emergency, call 112 first.</p>
      </section>

      <div className="select-wrap">
        <MapPin size={22} aria-hidden="true" />
        <label className="sr-only" htmlFor="clinic-state">{t("setup.stateTitle")}</label>
        <select id="clinic-state" className="select" value={code} onChange={(e) => setCode(e.target.value)}>
          <option value="" disabled>{t("setup.stateChoose")}</option>
          {SORTED.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}
        </select>
      </div>

      <div className="stack" style={{ marginTop: 16 }}>
        {code && list.map((f) => (
          <article key={f.name} className="card pad facility">
            <h2>{f.name}</h2>
            <p className="muted-p">{f.city}, {stateName}</p>
            <div className="chips" style={{ margin: "10px 0 12px" }}>
              <span className="tag">{f.type}</span>
              {f.emergency && <span className="tag red"><Siren size={14} weight="fill" aria-hidden="true" /> Emergency unit</span>}
              {f.verifiedAt && <span className="tag green">Confirmed {f.verifiedAt}</span>}
              {(f.services || []).map((s) => <span key={s} className="tag brand">{s}</span>)}
            </div>
            {f.hours && <p className="muted-p" style={{ marginBottom: 8 }}>Hours: {f.hours}</p>}
            {f.phone && <p className="muted-p" style={{ marginBottom: 8 }}>Phone: {f.phone}</p>}
            <a className="btn sm primary" style={{ width: "auto" }} target="_blank" rel="noopener noreferrer" href={mapsLink(f, stateName)}>
              <ArrowSquareOut size={18} aria-hidden="true" /> Open in Maps
            </a>
          </article>
        ))}
        {code && list.length === 0 && <div className="card pad muted-p">We do not have a list for {stateName} yet.</div>}
        <a className="btn" target="_blank" rel="noopener noreferrer" href={MAPS_NEAR_ME}><MapPin size={20} aria-hidden="true" /> Search hospitals near me in Maps</a>
      </div>

      <p className="soft note-box"><Info size={18} aria-hidden="true" style={{ flex: "none", marginTop: 2 }} /> This is a starter list of major public hospitals, not a verified registry. Opening hours, phone numbers and which tests are available are not listed because they could not be checked. Please call ahead when you can. In an emergency go to the nearest hospital.</p>
    </main>
  );
}
