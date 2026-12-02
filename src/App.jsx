import { useCallback, useEffect, useState } from "react";
import { TopBar } from "./components.jsx";
import Welcome from "./screens/Welcome.jsx";
import Home from "./screens/Home.jsx";
import Setup from "./screens/Setup.jsx";
import Chat from "./screens/Chat.jsx";
import Dashboard from "./screens/Dashboard.jsx";
import About from "./screens/About.jsx";

const ROUTES = ["welcome", "home", "check", "chat", "dashboard", "about"];
const SEEN_KEY = "mf_seen_welcome";

const seen = () => { try { return localStorage.getItem(SEEN_KEY) === "1"; } catch { return false; } };
const markSeen = () => { try { localStorage.setItem(SEEN_KEY, "1"); } catch { /* storage blocked */ } };

const read = () => {
  const h = (location.hash || "").replace("#", "");
  if (ROUTES.includes(h)) return h;
  return seen() ? "home" : "welcome";
};

export default function App() {
  const [route, setRoute] = useState(read);
  const [ctx, setCtx] = useState(null);
  const [chatKey, setChatKey] = useState(0);

  useEffect(() => {
    const on = () => setRoute(read());
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);

  const go = useCallback((r) => {
    if (location.hash !== `#${r}`) location.hash = r;
    else setRoute(r);
    window.scrollTo({ top: 0 });
  }, []);

  // A chat needs a setup first (a direct link or refresh lands here).
  const view = route === "chat" && !ctx ? "check" : route;

  const finishWelcome = () => { markSeen(); go("home"); };
  const startChat = (c) => { setCtx(c); setChatKey((k) => k + 1); go("chat"); };
  const newCheck = () => { setCtx(null); go("check"); };

  if (view === "welcome") return <Welcome onDone={finishWelcome} />;
  if (view === "chat") return <Chat key={chatKey} ctx={ctx} onBack={() => go("home")} onNew={newCheck} />;
  if (view === "check") return <div className="app"><Setup onDone={startChat} onExit={() => go("home")} /></div>;

  return (
    <div className="app">
      <TopBar route={view} go={go} />
      {view === "dashboard" ? <Dashboard /> : view === "about" ? <About go={go} /> : <Home go={go} />}
    </div>
  );
}
