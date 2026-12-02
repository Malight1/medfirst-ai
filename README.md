# MedFirst AI

**Know how urgent your symptoms are, in your own language. And give health teams an early warning when illness starts to spread.**

MedFirst AI is a symptom triage assistant for Nigeria with an outbreak surveillance dashboard behind it. A person describes how they feel in English, Pidgin, Yoruba, Hausa or Igbo, on the web or on WhatsApp, answers a few follow-up questions, and gets a clear result: **emergency**, **urgent** or **self-care**, with next steps and warning signs. Results that people choose to share, anonymously, feed a dashboard that spots unusual clusters of illness days before they would reach the health office.

Built by Evotekra Digital Limited. Powered by Claude.

| Triage on a phone | Result | Officer dashboard |
|---|---|---|
| ![Home](docs/home-mobile.jpg) | ![Result](docs/result-mobile.jpg) | ![Dashboard](docs/dashboard-desktop.jpg) |

## The problem

Most Nigerians decide whether to seek care by guessing, asking a neighbour or waiting. Clinics are far, tests cost money, and health information is rarely in Pidgin, Yoruba, Hausa or Igbo. At the same time, outbreaks of cholera, Lassa fever, meningitis and measles are usually noticed late, because the first signs are scattered across homes, pharmacies and phones, not clinics.

## What it does

**For the public**
- Triage in five languages, adjusted for who is unwell (self, child, someone else) and their age. The interface itself is translated, not only the AI's replies.
- Up to three short rounds of questions, then a plain-language result with steps, danger signs, and what a doctor may check for.
- **Type, speak or listen.** Voice input and read-aloud where the phone supports the language.
- **WhatsApp.** The same assessment as a WhatsApp conversation.
- **Works with no signal.** A danger-signs page, the call 112 button and the emergency screen keep working offline.
- A hospital finder by state, one tap to share a result on WhatsApp, and a history that stays on the device.

**For health teams** (sign-in required)
- A map of Nigeria with real state borders (36 states and the FCT), coloured by unusual activity or volume. Click a state to drill in.
- **Signal detection** per area and symptom group: last 7 days against the usual week, scored with a Poisson z score, with alert and watch thresholds. Fever with rash or stiff neck is treated as critical (measles, meningitis).
- **Recently resolved** clusters, a **7-day projection** on the epidemic curve, and a preset or **custom date range**.
- Symptom-group trends, age, urgency, language and channel breakdowns, a state drill-down, and filters that scope every number.
- A **situation report** written by Claude from the computed facts, ready to copy or send on WhatsApp. CSV export and print.
- Roles: a **national** officer sees every state, a **state** officer sees only their own.

## How Claude is used

| Where | What Claude does | Guard rails |
|---|---|---|
| `api/triage.js`, `api/whatsapp.js` | Runs the triage conversation in the patient's language and returns strict JSON (a question or a result). | Red flags are caught first by deterministic rules. Output is validated and normalised. At most 4 turns, then a result is forced. Fails closed. |
| `api/briefing.js` | Turns the dashboard's numeric facts into a short situation report. | Only anonymised numbers are sent. The prompt forbids inventing facts. The UI labels it as AI written. |

## Safety design

1. **Emergencies never wait for an AI.** `src/engine/redFlags.js` matches danger signs in English, Pidgin, Yoruba, Hausa and Igbo (typed with or without tone marks) in the browser and again on the server, and goes straight to a call 112 screen. 79 test phrases are published in [docs/SAFETY-TESTS.md](docs/SAFETY-TESTS.md).
2. **Never a diagnosis.** The model may name things a doctor should check, never state one as fact. Medicines are limited to paracetamol at label dose and oral rehydration.
3. **When unsure, escalate.** Between two tiers, the prompt picks the more urgent one.
4. **Fails closed.** If the model is unreachable or returns something malformed, the user sees a retry and a reminder to call 112. Offline, they are pointed to the danger-signs page. The app never invents an answer.
5. **Tests guard the translations too.** Every language must contain the emergency strings and the number 112 wherever it matters.

## Privacy design

- No names, phone numbers or addresses are asked for or stored.
- Sharing a check with health teams is the user's choice. It sends only: state, symptom group, urgency, age band, language, channel and up to four symptom keywords. The date is coarsened to the day.
- The server rejects any other field, and any symptom text that is not a plain keyword.
- **Small numbers are hidden.** Any (day, state) group below `MIN_CELL` (default 3) is removed before data leaves the server.
- Officers sign in with a one-time email link and must be on the `officers` list. The sign-in route answers the same whether or not an email is listed.
- On WhatsApp the phone number is used only to reply. The stored session key is a salted hash.
- Past checks live only on the device and can be cleared from the home page.

## Architecture

```
src/
  engine/        prompt, red flags, output normaliser, server turn, WhatsApp state machine, demo flow, client
  i18n/          interface text in 5 languages (shared by the website and the WhatsApp bot)
  lib/           geo (37 states), syndromes, outbreak detection, forecast, seeded demo data, live data client
  data/          Nigeria state borders, starter hospital list
  charts.jsx     dependency-free SVG charts: epidemic curve + projection, state map, sparklines, segmented bars
  screens/       Home, Setup, Chat, Clinics, Danger, Dashboard, SignIn, About
api/             Vercel functions: triage, briefing, events, signin, whatsapp (+ storage and rate-limit helpers)
supabase/        schema.sql
public/          service worker, manifest, icon
tests/           190 tests
scripts/         safety-report, import-facilities
```

No chart library. The dashboard computes everything in the browser from event records of this shape:

```js
{ t, state, lga, syn, symptoms[], tier, who, age, lang, src }
```

## Run it

```bash
npm install
npm run dev            # the app. Add ?demo to the URL for a scripted walkthrough with no service
npm test               # 190 tests
npm run build          # production build
npm run build:demo     # single-file build for sharing
npm run safety-report  # regenerate docs/SAFETY-TESTS.md
```

Without any setup the app runs in **demo mode**: scripted triage, and a dashboard on a seeded dataset of about 10,000 synthetic checks with planted outbreak-shaped clusters. It contains no real patient data and is labelled "Demonstration data".

To run the real routes locally use `vercel dev`, or `API_PROXY=http://localhost:3000 npm run dev` to proxy `/api` from the Vite server.

## Go live

1. **Deploy to Vercel** and set the variables in [.env.example](.env.example). `ANTHROPIC_API_KEY` alone turns on live triage and written reports.
2. **Database and officer login.** Create a Supabase project, run [supabase/schema.sql](supabase/schema.sql), then set `SUPABASE_URL`, `SUPABASE_SERVICE_KEY` and `SITE_URL`, and add `SITE_URL` to Supabase's allowed redirect URLs. Add officers:
   ```sql
   insert into officers (email, role) values ('epi@example.gov.ng', 'national');
   insert into officers (email, role, state) values ('officer@example.gov.ng', 'state', 'LA');
   ```
   With the database configured, the dashboard asks officers to sign in and shows live data. Without it, it shows the demonstration dataset.
3. **WhatsApp.** In Meta for Developers, create a WhatsApp Business app, set the webhook URL to `https://YOUR-SITE/api/whatsapp` with your `WHATSAPP_VERIFY_TOKEN`, subscribe to `messages`, and set `WHATSAPP_APP_SECRET`, `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID` and `WHATSAPP_HASH_SALT`. Set `VITE_WHATSAPP_NUMBER` to show the button on the home page.
4. **Hospitals.** Replace the starter list with verified records: `node scripts/import-facilities.mjs facilities.csv` (column format in the script).

## Honest status

What is tested: the triage engine, red flags in five languages, output handling, detection, forecast, event validation and suppression, officer access rules, the WhatsApp conversation and webhook (signature, retries, hashing), and translation completeness. Server routes are tested against stubbed model, database and WhatsApp responses.

What has **not** been run against the real services yet, because it needs accounts: the live Claude API, a Supabase project, the Meta WhatsApp Cloud API. Expect a first-run pass of fixing configuration.

What still needs people:
- **Clinical review.** A Nigerian doctor should review the prompt and the red-flag list before public launch.
- **Language review.** The Pidgin, Yoruba, Hausa and Igbo interface text, and the Yoruba, Hausa and Igbo red-flag phrases, were drafted by Claude and need a native speaker each. See `src/i18n/strings.js` and `docs/SAFETY-TESTS.md`. The danger-signs page is English only for now.
- **Hospital data.** The list is a starter set of major public hospitals, with no hours, phone numbers or test availability, because those could not be verified. Real hours and services (for example which sites can run a malaria test) need the Nigeria Health Facility Registry or a survey.
- **Voice coverage.** Browsers support English voice well. Yoruba, Hausa and Igbo speech recognition and read-aloud depend on the device, so those controls hide themselves when unsupported.
- **Sharing default.** The "share anonymously" box is ticked by default once a state is chosen. Decide whether your ethics review wants it unticked.
- **Rate limiting** is best effort per instance. Use the platform firewall or a shared store for hard limits.
- **Officer roles** are national and state. LGA-level roles need LGA data, which the app deliberately does not collect.

## Roadmap

1. Clinical and language review, then a pilot with one state surveillance team.
2. Verified facility registry with hours, phone numbers and services.
3. Offline triage for the most common danger patterns, and a translated danger-signs page.
4. Alerts: email or WhatsApp notification to officers when a new alert appears.
5. Outcome follow-up: a day later, ask whether care was sought, to measure and improve advice.

## Credits

State boundaries: GRID3, distributed by [geoBoundaries](https://www.geoboundaries.org) (gbOpen NGA ADM1, 2022), licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Simplified and projected for on-screen use.
