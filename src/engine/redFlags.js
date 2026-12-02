// Deterministic safety net. Runs in the browser BEFORE any AI call and again on the server, so an
// obvious emergency is never delayed by a network round trip or a model mistake.
//
// Text is normalised first (lower case, tone marks and under-dots removed, Hausa hooked letters
// flattened) because most people type Yoruba, Hausa and Igbo without diacritics. Patterns are therefore
// written in plain ASCII. They cover English, Nigerian Pidgin, Yoruba, Hausa and Igbo.
//
// Keep patterns narrow: false alarms are better than misses, but constant false alarms erode trust.
// The Yoruba, Hausa and Igbo patterns were drafted without a native speaker and need review: see
// docs/SAFETY-TESTS.md for every phrase that is currently tested.

export function normalize(text) {
  return String(text || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ɗ/g, "d").replace(/Ɗ/g, "d").replace(/ƙ/g, "k").replace(/Ƙ/g, "k")
    .replace(/ɓ/g, "b").replace(/Ɓ/g, "b").replace(/ƴ/g, "y").replace(/Ƴ/g, "y")
    .replace(/[’‘`´]/g, "'")
    .toLowerCase();
}

const FLAGS = [
  {
    id: "chest",
    test: /(chest|heart).{0,30}(pain|tight|pressure|squeez|crush)|(pain|tight|pressure).{0,20}(chest|heart)|chest dey (pain|tight)|\baya\b.{0,25}\bdun|ciwon kirji|kirji.{0,20}(ciwo|matse|damu)|mgbu obi|obi.{0,14}(egbu|mgbu|ewe)/,
  },
  {
    id: "breath",
    test: /(can'?t|cannot|no fit|not able to|hard to|difficult to|struggling to|wahala to).{0,15}breath|breath(ing)? (is )?(very )?(hard|difficult|fast)|gasping|choking|shortness of breath|no dey breath|breath no dey|ko le (mi|simi)\b|mi o le (mi|simi)\b|mi ko le (mi|simi)\b|(ba|babu).{0,25}numfashi|numfashi.{0,20}(wahala|kasa|matse|tsaya)|wahalar numfashi|kasa numfashi|enweghi.{0,8}ike.{0,6}iku ume|iku ume.{0,15}(siri ike|esiri ike|esighi|adigh)/,
  },
  {
    id: "unconscious",
    test: /unconscious|unresponsive|not responding|won'?t wake|no wake|passed out|pass out|faint(ed|ing)?\b|collapsed|no dey (wake|respond|talk)|don (faint|collapse)|\bdaku\b|\bti daku\b|\bya suma\b|\bta suma\b|\bsuma\b|ba (ya|ta) (amsa|farka|motsi)|bai farka|\bo (daa|daala)\b|daa n'?ala/,
  },
  {
    id: "seizure",
    test: /seizure|convuls|fitting|\bfit(s)? (don|dey|catch)|epilep|shaking all over|foam(ing)?( at)? (the )?mouth|mouth.{0,12}(foam|froth)|froth|warapa|gbon gbogbo ara|farfadiya|girgiza duka jiki|odido/,
  },
  {
    id: "stroke",
    test: /(face|mouth).{0,15}(droop|crooked|twist)|slurred speech|(arm|leg).{0,15}(weak|numb|can'?t move)|sudden(ly)? (weak|numb)/,
  },
  {
    id: "bleeding",
    test: /(heavy|too much|plenty|won'?t stop|can'?t stop|no dey stop).{0,20}bleed|bleed.{0,20}(won'?t stop|heavily|a lot|plenty)|blood dey (comot|flow|pour)|vomit(ing)? blood|coughing (up )?blood|blood in (my )?(vomit|stool)|eje (pupo|ko duro)|eje.{0,12}(n|ni) ?(jade|san|ro).{0,15}(pupo|ko duro)|jini (yana|na|ya)? ?(zuba|kwarara|fita)|zubar (da )?jini|jini ba (ya|ta) (tsaya|dain)|amai da jini|tari da jini|obara.{0,12}(na-?)?(agba|asopu|apu|eche)|obara (agaghi|ga-?agh) akwusi|akwusi obara/,
  },
  {
    id: "pregnancy",
    test: /pregnan.{0,40}(bleed|blood|pain|no feel|not moving)|(bleed|blood).{0,40}pregnan|oyun.{0,40}eje|eje.{0,40}oyun|juna biyu.{0,40}(jini|zubar|ciwo)|jini.{0,40}juna biyu|afo ime.{0,40}obara|obara.{0,40}afo ime/,
  },
  {
    id: "snake",
    test: /snake ?bite|bitten by (a )?snake|snake (don )?bite|ejo (je|buje|ti je|ti buje)|maciji.{0,12}(ya|ta)? ?ciji|macijiya.{0,10}(ta )?ciji|cizon maciji|agwo (ata|tara)|agwo.{0,10}(ata|tara)/,
  },
  {
    id: "poison",
    test: /poison|swallowed (a lot|too many|bleach|kerosene|chemical|pesticide|rat)|drank (kerosene|bleach|sniper|pesticide)|overdos|majele|\bguba\b|\bnsi\b/,
  },
  {
    id: "allergy",
    test: /(face|lips?|tongue|throat).{0,15}swoll|swelling of (the )?(face|lips?|tongue|throat)|anaphyla/,
  },
  {
    id: "selfharm",
    test: /(kill|end) (myself|my life)|suicid|want to die|wan (die|kill myself)|self.?harm|mo fe (pa ara mi|ku)|pa ara mi|(zan|na so|ina so).{0,12}kashe (kaina|kansa)|kashe kaina|ina so (in|na) mutu|choro inwu|igbu onwe/,
  },
];

export function detectRedFlag(text) {
  const t = normalize(text);
  if (!t) return null;
  const hit = FLAGS.find((f) => f.test.test(t));
  return hit ? hit.id : null;
}

export function redFlagResult(id) {
  const selfHarm = id === "selfharm";
  return {
    kind: "result",
    tier: "emergency",
    headline: selfHarm ? "Please get help right now" : "Go to the hospital now",
    summary: selfHarm
      ? "What you wrote worries us. You deserve support right now, and you do not have to face this alone. Please reach a trusted person or emergency service straight away."
      : "What you described can be life threatening. Please do not wait for more questions. Call 112 or get to the nearest hospital now.",
    actions: selfHarm
      ? [
          "Call 112 or go to the nearest hospital emergency room",
          "Stay with someone you trust. Do not stay alone",
          "Move away from anything you could use to hurt yourself",
          "Tell a family member, friend or religious leader how you feel",
        ]
      : [
          "Call 112 or get the nearest person with a vehicle to take the patient to a hospital now",
          "Do not let the patient walk about or drive. Keep them sitting or lying down",
          "Stay with the patient and keep them calm",
          "Do not give food, drink or traditional mixtures",
          "Bring any medicines the patient takes",
        ],
    watch_for: [],
    ask_doctor_about: [],
    symptoms: [],
    local: true,
  };
}
