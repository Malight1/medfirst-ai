import { useState } from "react";
import { Envelope, ShieldCheck, ChartBar } from "@phosphor-icons/react";
import { requestSignIn } from "../lib/live.js";

export default function SignIn({ onDemo, denied }) {
  const [email, setEmail] = useState("");
  const [phase, setPhase] = useState("idle"); // idle | sending | sent | error

  const submit = async (e) => {
    e.preventDefault();
    if (phase === "sending") return;
    setPhase("sending");
    setPhase((await requestSignIn(email.trim())) ? "sent" : "error");
  };

  return (
    <main className="page home" style={{ paddingTop: 36 }}>
      <span className="tag brand"><ShieldCheck size={16} weight="fill" aria-hidden="true" /> Health officers</span>
      <h1 style={{ fontSize: 30, margin: "14px 0 10px" }}>{denied ? "This account does not have access" : "Sign in to the surveillance dashboard"}</h1>
      <p className="muted-p" style={{ fontSize: 17, marginBottom: 22 }}>
        {denied
          ? "Your email is not on the list of health officers. Ask your state or national lead to add you, then sign in again."
          : "Enter your work email. We will send a one-time sign-in link. The dashboard shows anonymous, grouped data and is only for approved health officers."}
      </p>

      {phase === "sent" ? (
        <div className="soft" style={{ padding: 18 }}>
          <strong>Check your email.</strong>
          <p className="muted-p" style={{ marginTop: 6 }}>If {email} is registered, a sign-in link is on its way. It works once and expires soon.</p>
        </div>
      ) : (
        <form onSubmit={submit} className="stack">
          <label className="sr-only" htmlFor="officer-email">Work email</label>
          <div className="select-wrap">
            <Envelope size={22} aria-hidden="true" />
            <input id="officer-email" type="email" required autoComplete="email" inputMode="email" className="select" style={{ backgroundImage: "none" }}
              placeholder="you@health.gov.ng" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <button className="btn primary" disabled={phase === "sending" || !email.trim()}>{phase === "sending" ? "Sending" : "Email me a sign-in link"}</button>
          {phase === "error" && <p className="muted-p" style={{ color: "var(--red-ink)" }}>We could not send the link just now. Please try again.</p>}
        </form>
      )}

      <button className="btn ghost" style={{ marginTop: 18 }} onClick={onDemo}><ChartBar size={20} aria-hidden="true" /> View demonstration data instead</button>
    </main>
  );
}
