import { useCallback, useEffect, useRef, useState } from "react";
import { PaperPlaneTilt, Pulse, ShieldCheck, ArrowCounterClockwise, Microphone, Stop, SpeakerHigh, WifiSlash } from "@phosphor-icons/react";
import { runTurn, engineMode } from "../engine/index.js";
import { recordCheck, classify } from "../lib/store.js";
import { postEvent } from "../lib/live.js";
import { canListen, listen, speak, stopSpeaking, useCanSpeak } from "../lib/speech.js";
import { useI18n } from "../i18n/index.jsx";
import { BackButton, ResultCard, EmergencySheet, EmergencyNumber } from "../components.jsx";

const MAX_LEN = 600;
const STARTERS = ["Fever", "Headache", "Vomiting", "Cough", "Body pain", "Diarrhoea"];
let uid = 0;

export default function Chat({ ctx, onBack, onNew }) {
  const { t } = useI18n();
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState("");
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(null); // null | "error" | "offline"
  const [done, setDone] = useState(false);
  const [sos, setSos] = useState(null);
  const [listening, setListening] = useState(false);
  const [micErr, setMicErr] = useState(false);
  const [speakingId, setSpeakingId] = useState(null);
  const endRef = useRef(null);
  const inputRef = useRef(null);
  const abortRef = useRef(null);
  const stopMic = useRef(null);
  const mode = engineMode();
  const canSpeak = useCanSpeak(ctx.lang);

  useEffect(() => () => { abortRef.current?.abort(); stopMic.current?.(); stopSpeaking(); }, []);
  useEffect(() => { endRef.current?.scrollIntoView({ block: "end" }); }, [msgs, pending, failed]);
  useEffect(() => { if (!pending && !done) inputRef.current?.focus({ preventScroll: true }); }, [pending, done]);

  const ask = useCallback(async (list) => {
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;
    setPending(true);
    setFailed(null);
    try {
      const turn = await runTurn({ ctx, messages: list, signal: ac.signal });
      if (ac.signal.aborted) return;
      if (turn.kind === "result") {
        setMsgs((m) => [...m, { id: ++uid, role: "ai", result: turn }]);
        setDone(true);
        const userText = list.filter((m) => m.role === "user").map((m) => m.text).join(" ");
        recordCheck({ ctx, result: turn, userText });
        if (ctx.state && ctx.share) {
          postEvent({
            state: ctx.state, syn: classify(turn.symptoms, userText), tier: turn.tier, who: ctx.who, age: ctx.age, lang: ctx.lang, src: "web",
            symptoms: (turn.symptoms || []).filter((s) => /^[a-z][a-z ]{1,38}$/.test(s)).slice(0, 4),
          });
        }
        if (turn.tier === "emergency") setSos(turn);
      } else {
        setMsgs((m) => [...m, { id: ++uid, role: "ai", text: turn.message, replies: turn.replies }]);
      }
    } catch (e) {
      if (e?.name === "AbortError" || ac.signal.aborted) return;
      setFailed(typeof navigator !== "undefined" && navigator.onLine === false ? "offline" : "error");
    } finally {
      if (!ac.signal.aborted) setPending(false);
    }
  }, [ctx]);

  const send = (raw) => {
    const v = String(raw ?? text).trim().slice(0, MAX_LEN);
    if (!v || pending || done) return;
    stopMic.current?.();
    const next = [...msgs, { id: ++uid, role: "user", text: v }];
    setMsgs(next);
    setText("");
    ask(next.filter((m) => m.text));
  };
  const retry = () => ask(msgs.filter((m) => m.text));
  const onKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); }
  };

  const toggleMic = () => {
    if (listening) { stopMic.current?.(); return; }
    setMicErr(false);
    setListening(true);
    stopMic.current = listen(ctx.lang, {
      onText: (v) => setText(v.slice(0, MAX_LEN)),
      onEnd: () => setListening(false),
      onError: (code) => { if (code !== "no-speech" && code !== "aborted") setMicErr(true); },
    });
  };

  const readAloud = (m) => {
    if (speakingId === m.id) { stopSpeaking(); setSpeakingId(null); return; }
    setSpeakingId(m.id);
    speak(m.text, ctx.lang, () => setSpeakingId((id) => (id === m.id ? null : id)));
  };

  const lastAi = [...msgs].reverse().find((m) => m.role === "ai");
  const showReplies = !pending && !done && !failed && lastAi?.replies?.length && msgs[msgs.length - 1] === lastAi;

  return (
    <div className="chat">
      <header className="chat-head">
        <div className="page">
          <BackButton onClick={onBack} label={t("chat.leave")} />
          <div className="chat-title">
            <b>MedFirst AI</b>
            <span>{t(`chat.sub.${ctx.who}`)} · {ctx.lang}</span>
          </div>
          <EmergencyNumber className="btn danger sm">{t("chat.call")}</EmergencyNumber>
        </div>
      </header>
      <div className="notice">
        <div className="page"><ShieldCheck size={16} weight="fill" aria-hidden="true" /> {t("chat.notice")}</div>
      </div>

      <div className="chat-scroll" role="log" aria-live="polite" aria-label="Conversation">
        <div className="page">
          {msgs.length === 0 && (
            <section className="intro">
              <div className="mark"><Pulse size={30} weight="bold" aria-hidden="true" /></div>
              <h2>{t(`chat.intro.${ctx.who}`)}</h2>
              <p>{t(`chat.intro.${ctx.who}.d`)}</p>
              <div className="chips" aria-label="Quick symptoms">
                {STARTERS.map((s) => {
                  const label = t(`sym.${s}`);
                  return <button key={s} className="chip" onClick={() => { setText((v) => (v ? `${v}, ${label.toLowerCase()}` : label)); inputRef.current?.focus(); }}>{label}</button>;
                })}
              </div>
              {mode === "demo" && <p className="hint" style={{ marginTop: 18 }}>Demo walkthrough. Replies are pre-written.</p>}
            </section>
          )}

          {msgs.map((m) =>
            m.result ? (
              <ResultCard key={m.id} result={m.result} speakLang={ctx.lang} />
            ) : (
              <div key={m.id} className={`msg ${m.role}`}>
                <div className="bubble-wrap">
                  <div className="bubble">{m.text}</div>
                  {m.role === "ai" && canSpeak && (
                    <button className="listen" onClick={() => readAloud(m)} aria-pressed={speakingId === m.id}>
                      {speakingId === m.id ? <Stop size={16} weight="fill" aria-hidden="true" /> : <SpeakerHigh size={16} aria-hidden="true" />}
                      {speakingId === m.id ? t("res.stop") : t("chat.listen")}
                    </button>
                  )}
                </div>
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
                {failed === "offline" ? (
                  <>
                    <strong><WifiSlash size={18} style={{ verticalAlign: "-3px", marginRight: 6 }} aria-hidden="true" />{t("chat.offline")}</strong>
                    <div style={{ margin: "6px 0 12px" }}>{t("chat.offlineSub")}</div>
                    <a className="btn sm" style={{ background: "#fff" }} href="#danger">{t("chat.offlineLink")}</a>
                  </>
                ) : (
                  <>
                    <strong>{t("chat.error")}</strong>
                    <div style={{ margin: "6px 0 12px" }}>{t("chat.errorSub")}</div>
                    <button className="btn sm" style={{ background: "#fff" }} onClick={retry}>
                      <ArrowCounterClockwise size={18} aria-hidden="true" /> {t("chat.retry")}
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>
      </div>

      <div className="composer">
        <div className="page">
          {done ? (
            <button className="btn primary" onClick={onNew}>{t("chat.new")}</button>
          ) : (
            <>
              <div className="composer-in">
                <label className="sr-only" htmlFor="msg">{t("chat.placeholder")}</label>
                <textarea id="msg" ref={inputRef} className="field" rows={1} value={text} maxLength={MAX_LEN}
                  onChange={(e) => setText(e.target.value)} onKeyDown={onKey}
                  placeholder={listening ? "…" : t("chat.placeholder")} disabled={pending} enterKeyHint="send" />
                {canListen && (
                  <button className={`mic ${listening ? "on" : ""}`} onClick={toggleMic} disabled={pending} aria-pressed={listening}
                    aria-label={listening ? t("chat.micStop") : t("chat.mic")}>
                    {listening ? <Stop size={22} weight="fill" aria-hidden="true" /> : <Microphone size={22} aria-hidden="true" />}
                  </button>
                )}
                <button className="send" onClick={() => send()} disabled={!text.trim() || pending} aria-label={t("chat.send")}>
                  <PaperPlaneTilt size={24} weight="fill" aria-hidden="true" />
                </button>
              </div>
              <p className="hint" aria-live="polite">{micErr ? t("chat.micFail") : t("chat.privacy")}</p>
            </>
          )}
        </div>
      </div>

      {sos && <EmergencySheet result={sos} who={ctx.who} onClose={() => setSos(null)} />}
    </div>
  );
}
