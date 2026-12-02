# MedFirst AI

**Know how urgent your symptoms are, in your own language. And give health teams an early warning when illness starts to spread.**

MedFirst AI is a symptom triage assistant for Nigeria with an outbreak surveillance dashboard behind it. A person describes how they feel in English, Pidgin, Yoruba, Hausa or Igbo, answers a few follow-up questions, and gets a clear result: **emergency**, **urgent** or **self-care**, with next steps and warning signs. Anonymous results from many people feed a dashboard that spots unusual clusters of illness days before they would reach the health office.

Built by Evotekra Digital Limited. Powered by Claude.

| Triage on a phone | Result | Outbreak dashboard |
|---|---|---|
| ![Home](docs/home-mobile.jpg) | ![Result](docs/result-mobile.jpg) | ![Dashboard](docs/dashboard-desktop.jpg) |

## The problem

Most Nigerians decide whether to seek care by guessing, asking a neighbour or waiting. Clinics are far, tests cost money, and health information is rarely in Pidgin, Yoruba, Hausa or Igbo. At the same time, outbreaks of cholera, Lassa fever, meningitis and measles are usually noticed late, because the first signs are scattered across homes, pharmacies and phones, not clinics.

## What it does

**For the public**
- Triage in five languages, adjusted for who is unwell (self, child, someone else) and their age.
- Up to three short rounds of questions, then a plain-language result with steps, danger signs, and what a doctor may check for.
- One tap to find a clinic, share the result on WhatsApp, or call 112.
- Past checks stay on the device only.

**For health teams**
- A tile map of all 36 states and the FCT, coloured by unusual activity or volume.
- **Signal detection** per area and symptom group: last 7 days against the usual week, scored with a Poisson z score, with alert and watch thresholds. Fever with rash or stiff neck is treated as critical (measles, meningitis).
- Epidemic curve, symptom-group trends, age, urgency, language and channel breakdowns, a state drill-down, and a time-range / group / urgency filter that scopes every number.
- A **situation report** written by Claude from the computed facts, ready to copy or send on WhatsApp. CSV export and print.

## How Claude is used

| Where | What Claude does | Guard rails |
|---|---|---|
| `api/triage.js` | Runs the triage conversation in the patient's language and returns strict JSON (a question or a result). | Red flags are caught first by deterministic rules. Output is validated and normalised. At most 4 turns, then a result is forced. Fails closed. |
| `api/briefing.js` | Turns the dashboard's numeric facts into a short situation report. | Only anonymised numbers are sent. The prompt forbids inventing facts. The UI labels it as AI written. |

## Safety design

1. **Emergencies never wait for an AI.** `src/engine/redFlags.js` matches danger signs (chest pain, trouble breathing, seizure, heavy bleeding, stroke signs, snake bite, self-harm, and Pidgin phrasings) in the browser and again on the server, and goes straight to a call 112 screen.
2. **Never a diagnosis.** The model may name things a doctor should check, never state one as fact. Medicines are limited to paracetamol at label dose and oral rehydration. No antibiotics, no aspirin advice for chest pain beyond "ask the 112 operator".
3. **When unsure, escalate.** Between two tiers, the prompt picks the more urgent one.
4. **Fails closed.** If the model is unreachable or returns something malformed, the user sees a retry and a reminder to call 112. The app never invents an answer.
5. **Private by design.** No names, phone numbers or addresses. Choosing a state is optional.

## Architecture

```
src/
  engine/        prompt, red flags, output normaliser, demo flow, client (live | shared | demo)
  lib/           geo (37 tiles), syndromes, seeded data, outbreak detection, on-device store
  charts.jsx     dependency-free SVG charts: epidemic curve, tile map, sparklines, segmented bars
  screens/       Welcome, Home, Setup, Chat, Dashboard, About
api/             Vercel functions: triage, briefing, rate-limit guard
tests/           48 tests: red flags, output handling, detection, API routes
```

No chart library and no backend database. Everything the dashboard shows is computed in the browser from event records of this shape:

```js
{ t, state, lga, syn, symptoms[], tier, who, age, lang, src }
```

## Run it

```bash
npm install
npm run dev          # the app. Add ?demo to the URL for a scripted walkthrough with no service
npm test             # 48 tests
npm run build        # production build
npm run build:demo   # single-file build for sharing
```

**Live triage** needs a server for the two `api/` routes. Deploy to Vercel, set `ANTHROPIC_API_KEY` (see `.env.example`), and it works. Locally, use `vercel dev`.

## Honest status

- The dashboard runs on a **seeded demonstration dataset** (about 10,000 synthetic checks over 90 days with planted outbreak-shaped clusters) plus any checks made on the device. It contains no real patient data.
- The prompt and red-flag list need **clinical review** by a Nigerian doctor before public launch.
- The rate limiter is best effort per instance. Production should use the platform firewall or a shared store.
- Production data flow: a `POST /api/events` endpoint writing the event shape above to a database (with state-level coarsening and k-anonymity on small areas), and the WhatsApp channel through the Cloud API. Neither is built yet.

## Roadmap

1. Clinical review and a pilot with one state surveillance team.
2. Event ingest and real data in the dashboard; role-based access for health officers.
3. WhatsApp triage on the same engine.
4. Facility finder with verified clinics and opening hours.
5. Voice input for low-literacy users.
