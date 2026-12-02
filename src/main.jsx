import { createRoot } from "react-dom/client";
import "./styles.css";
import App from "./App.jsx";
import { I18nProvider } from "./i18n/index.jsx";

createRoot(document.getElementById("root")).render(<I18nProvider><App /></I18nProvider>);

// Offline support. Not in the shared demo page, where service workers are not allowed.
if (import.meta.env.PROD && import.meta.env.MODE !== "artifact" && "serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
}
