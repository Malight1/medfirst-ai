// The five "syndromes" the dashboard groups symptom checks into.
// Colours are slots 2, 1, 3 and 7 of the validated categorical palette, in an order that passes
// the adjacent-pair colour-blind checks (stacked charts only compare neighbours). "Other" is neutral grey.

export const SYNDROMES = [
  {
    id: "fever", label: "Fever and malaria-like", short: "Fever", color: "#eb6834", weight: 1.0,
    symptoms: ["fever", "headache", "chills", "body pain", "weakness", "night sweats"],
    action: "Ask clinics to test for malaria and typhoid, and share any positive results with the state team.",
  },
  {
    id: "gi", label: "Stomach and diarrhoea", short: "Stomach", color: "#2a78d6", weight: 1.25,
    symptoms: ["diarrhea", "vomiting", "stomach pain", "loss of appetite", "dehydration"],
    action: "Test local water sources, promote oral rehydration, and send a team to the affected communities.",
  },
  {
    id: "resp", label: "Cough and breathing", short: "Breathing", color: "#1baf7a", weight: 1.1,
    symptoms: ["cough", "sore throat", "difficulty breathing", "chest pain", "runny nose"],
    action: "Keep watching daily. Alert clinics and check for a possible respiratory cluster if cases keep rising.",
  },
  {
    id: "rash", label: "Fever with rash or stiff neck", short: "Rash or neck", color: "#6250d6", weight: 1.6,
    symptoms: ["fever", "rash", "stiff neck", "sensitivity to light", "vomiting"],
    action: "Treat as a priority. Alert the state epidemiologist, check for measles or meningitis, and prepare vaccination and treatment supplies.",
  },
  {
    id: "other", label: "Other", short: "Other", color: "#8d9a95", weight: 0.6,
    symptoms: ["skin problem", "injury", "eye problem", "toothache", "back pain", "dizziness"],
    action: "",
  },
];

export const SYN = Object.fromEntries(SYNDROMES.map((s) => [s.id, s]));

export const TIER_LABEL = { emergency: "Emergency", urgent: "Urgent", self_care: "Self-care" };
export const AGE_BANDS = ["0 to 1 year", "1 to 5 years", "6 to 12 years", "13 to 17 years", "18 to 40 years", "41 to 60 years", "60+ years"];
export const LANGS = ["English", "Pidgin", "Yoruba", "Hausa", "Igbo"];
