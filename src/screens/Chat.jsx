import { useCallback, useEffect, useRef, useState } from "react";
import { PaperPlaneTilt, Pulse, ShieldCheck, ArrowCounterClockwise } from "@phosphor-icons/react";
import { runTurn, engineMode } from "../engine/index.js";
import { recordCheck } from "../lib/store.js";
import { BackButton, ResultCard, EmergencySheet, EmergencyNumber } from "../components.jsx";

const MAX_LEN = 600;
const STARTERS = ["Fever", "Headache", "Vomiting", "Cough", "Body pain", "Diarrhoea"];

const WHO_NOUN = { myself: "you", child: "your child", other: "the patient" };
const INTRO = {
  myself: ["How are you feeling?", "Describe your symptoms in your own words."],
  child: ["What is wrong with your child?", "Describe the symptoms and how long they have lasted."],
  other: ["Describe their symptoms", "Tell us what you can see and how long it has lasted."],
};

let uid = 0;

export default function Chat({ ctx, onBack, onNew }) {
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState("");
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const [done, setDone] = useState(false);
  const [sos, setSos] = useState(null);
  const endRef = useRef(null);
  const inputRef = useRef(null);
  const abortRef = useRef(null);
  const mode = engineMode();

  useEffect(() => () => abortRef.current?.abort(), []);
  useEffect(() => { endRef.current?.scrollIntoView({ block: "end" }); }, [msgs, pending, failed]);
  useEffect(() => { if (!pending && !done) inputRef.current?.focus({ preventScroll: true }); }, [pending, done]);

  const ask = useCallback(async (list) => {
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;
    setPending(true);
    setFailed(false);
    try {
      const turn = await runTurn({ ctx, messages: list, signal: ac.signal });
      if (ac.signal.aborted) return;
      if (turn.kind === "result") {
        setMsgs((m) => [...m, { id: ++uid, role: "ai", result: turn }]);
        setDone(true);
        recordCheck({ ctx, result: turn, userText: list.filter((m) => m.role === "user").map((m) => m.text).join(" ") });
        if (turn.tier === "emergency") setSos(turn);
      } else {
        setMsgs((m) => [...m, { id: ++uid, role: "ai", text: turn.message, replies: turn.replies }]);
      }
    } catch (e) {
      if (e?.name === "AbortError" || ac.signal.aborted) return;
      setFailed(true);
    } finally {
      if (!ac.signal.aborted) setPending(false);
    }
  }, [ctx]);

  const send = (raw) => {
    const t = String(raw ?? text).trim().slice(0, MAX_LEN);
    if (!t || pending || done) return;
    const next = [...msgs, { id: ++uid, role: "user", text: t }];
    setMsgs(next);
    setText("");
    ask(next.filter((m) => m.text));
  };

  const retry = () => ask(msgs.filter((m) => m.text));

  const onKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send();
    }
  };

  const lastAi = [...msgs].reverse().find((m) => m.role === "ai");
  const showReplies = !pending && !done && !failed && lastAi?.replies?.length && msgs[msgs.length - 1] === lastAi;
  const intro = INTRO[ctx.who] || INTRO.myself;

  return (
    <div className="chat">
      <header className="chat-head">
        <div className="page">
          <BackButton onClick={onBack} label="Leave this check" />
          <div className="chat-title">
            <b>MedFirst AI</b>
            <span>Check for {WHO_NOUN[ctx.who]} · {ctx.lang}</span>
          </div>
          <EmergencyNumber className="btn danger sm">Call 112</EmergencyNumber>
        </div>
      </header>
      <div className="notice">
        <div className="page"><ShieldCheck size={16} weight="fill" aria-hidden="true" /> Guidance only. Always see a health professional if unsure.</div>
      </div>

      <div className="chat-scroll" role="log" aria-live="polite" aria-label="Conversation">
        <div className="page">
          {msgs.length === 0 && (
            <section className="intro">
              <div className="mark"><Pulse size={30} weight="bold" aria-hidden="true" /></div>
              <h2>{intro[0]}</h2>
              <p>{intro[1]} You can write in {ctx.lang}.</p>
              <div className="chips" aria-label="Quick symptoms">
                {STARTERS.map((s) => (
                  <button key={s} className="chip" onClick={() => { setText((t) => (t ? `${t}, ${s.toLowerCase()}` : s)); inputRef.current?.focus(); }}>{s}</button>
                ))}
              </div>
              {mode === "demo" && <p className="hint" style={{ marginTop: 18 }}>Demo walkthrough. Replies are pre-written.</p>}
            </section>
          )}

          {msgs.map((m) =>
            m.result ? (
              <ResultCard key={m.id} result={m.result} />
            ) : (
              <div key={m.id} className={`msg ${m.role}`}>
                <div className="bubble">{m.text}</div>
              </div>
            )
          )}

          {showReplies && (
            <div className="replies" aria-label="Suggested answers">
              {lastAi.replies.map((r) => <button key={r} className="chip" onClick={() => send(r)}>{r}</button>)}
            </div>
          )}

          {pending && (
            <div className="msg ai" aria-label="MedFirst AI is typing">
              <span className="typing"><i /><i /><i /></span>
            </div>
          )}

          {failed && (
            <div className="msg ai">
              <div className="bubble err">
                <strong>We could not get an answer just now.</strong>
                <div style={{ margin: "6px 0 12px" }}>Check your connection and try again. If this is an emergency, call 112 now.</div>
                <button className="btn sm" style={{ background: "#fff" }} onClick={retry}>
                  <ArrowCounterClockwise size={18} aria-hidden="true" /> Try again
                </button>
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>
      </div>

      <div className="composer">
        <div className="page">
          {done ? (
            <button className="btn primary" onClick={onNew}>Start a new check</button>
          ) : (
            <>
              <div className="composer-in">
                <label className="sr-only" htmlFor="msg">Describe the symptoms</label>
                <textarea id="msg" ref={inputRef} className="field" rows={1} value={text} maxLength={MAX_LEN}
                  onChange={(e) => setText(e.target.value)} onKeyDown={onKey}
                  placeholder={`Type in ${ctx.lang}`} disabled={pending} enterKeyHint="send" />
                <button className="send" onClick={() => send()} disabled={!text.trim() || pending} aria-label="Send">
                  <PaperPlaneTilt size={24} weight="fill" aria-hidden="true" />
                </button>
              </div>
              <p className="hint">We never ask for your name or phone number.</p>
            </>
          )}
        </div>
      </div>

      {sos && <EmergencySheet result={sos} who={ctx.who} onClose={() => setSos(null)} />}
    </div>
  );
}
