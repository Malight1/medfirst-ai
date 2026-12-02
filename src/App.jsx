import { useCallback, useEffect, useState } from "react";
import { TopBar } from "./components.jsx";
import Home from "./screens/Home.jsx";
import Setup from "./screens/Setup.jsx";
import Chat from "./screens/Chat.jsx";
import Dashboard from "./screens/Dashboard.jsx";
import About from "./screens/About.jsx";
import Clinics from "./screens/Clinics.jsx";
import Danger from "./screens/Danger.jsx";
import { captureTokenFromHash } from "./lib/live.js";

const ROUTES = ["home", "check", "chat", "dashboard", "about", "clinics", "danger"];

captureTokenFromHash();

const read = () => {
  const h = (location.hash || "").replace("#", "");
  return ROUTES.includes(h) ? h : "home";
};

export default function App() {
  const [route, setRoute] = useState(read);
  const [ctx, setCtx] = useState(null);
  const [chatKey, setChatKey] = useState(0);
  const [dashKey, setDashKey] = useState(0);

  useEffect(() => {
    const on = () => {
      // The sign-in email link can land on a tab that is already open
      if (captureTokenFromHash()) setDashKey((k) => k + 1);
      setRoute(read());
      window.scrollTo({ top: 0 });
    };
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

  const startChat = (c) => { setCtx(c); setChatKey((k) => k + 1); go("chat"); };
  const newCheck = () => { setCtx(null); go("check"); };

  if (view === "chat") return <Chat key={chatKey} ctx={ctx} onBack={() => go("home")} onNew={newCheck} />;
  if (view === "check") return <div className="app"><Setup onDone={startChat} onExit={() => go("home")} /></div>;

  return (
    <div className="app">
      <TopBar route={view} go={go} />
      {view === "dashboard" ? <Dashboard key={dashKey} />
        : view === "about" ? <About go={go} />
        : view === "clinics" ? <Clinics />
        : view === "danger" ? <Danger />
        : <Home go={go} />}
    </div>
  );
}
