// On-device storage: the user's own checks. Nothing here leaves the device in the demo build.
// In production the same event shape would be sent to a server ingest endpoint (see README).

const EV = "mf_events";
const HI = "mf_history";

const read = (k) => { try { return JSON.parse(localStorage.getItem(k) || "[]"); } catch { return []; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage blocked */ } };

const KEYWORDS = [
  ["rash", /rash|stiff neck|neck stiff|light sensitiv|measles|meningit/],
  ["gi", /diarr|vomit|stomach|abdom|purg|belly|cholera|typhoid|dehydrat/],
  ["resp", /cough|breath|throat|chest|asthma|wheez|catarrh|runny nose|sneez/],
  ["fever", /fever|hot body|malaria|chill|headache|joint|body pain|sweat|weak/],
];

export function classify(symptoms = [], text = "") {
  const hay = `${symptoms.join(" ")} ${text}`.toLowerCase();
  const hit = KEYWORDS.find(([, re]) => re.test(hay));
  return hit ? hit[0] : "other";
}

export const loadLocalEvents = () => read(EV);
export const loadHistory = () => read(HI);
export const clearLocal = () => { write(EV, []); write(HI, []); };

export function recordCheck({ ctx, result, userText }) {
  const now = Date.now();
  if (ctx.state) {
    const events = read(EV);
    events.push({
      id: `d${now}`, t: now, state: ctx.state, lga: "Not given",
      syn: classify(result.symptoms, userText), symptoms: (result.symptoms || []).slice(0, 4),
      who: ctx.who, age: ctx.age, tier: result.tier, lang: ctx.lang, src: "web", device: true,
    });
    write(EV, events.slice(-200));
  }
  const hist = read(HI);
  hist.unshift({ id: `h${now}`, t: now, who: ctx.who, lang: ctx.lang, tier: result.tier, headline: result.headline, result });
  write(HI, hist.slice(0, 8));
}
