// Deterministic safety net. Runs in the browser BEFORE any AI call so an obvious
// emergency is never delayed by a network round trip or a model mistake.
// Keep patterns narrow: false alarms are better than misses, but constant false alarms erode trust.

const FLAGS = [
  { id: "chest", test: /(chest|heart).{0,30}(pain|tight|pressure|squeez|crush)|(pain|tight|pressure).{0,20}(chest|heart)|chest dey (pain|tight)/i },
  { id: "breath", test: /(can'?t|cannot|no fit|not able to|hard to|difficult to|struggling to|wahala to).{0,15}breath|breath(ing)? (is )?(very )?(hard|difficult|fast)|gasping|choking|shortness of breath/i },
  { id: "unconscious", test: /unconscious|unresponsive|not responding|won'?t wake|no wake|passed out|faint(ed|ing)?\b|collapsed|no dey (wake|respond|talk)|don (faint|collapse)/i },
  { id: "seizure", test: /seizure|convuls|fitting|\bfit(s)? (don|dey)|epilep|shaking all over/i },
  { id: "stroke", test: /(face|mouth).{0,15}(droop|crooked|twist)|slurred speech|(arm|leg).{0,15}(weak|numb|can'?t move)|sudden(ly)? (weak|numb)/i },
  { id: "bleeding", test: /(heavy|too much|plenty|won'?t stop|can'?t stop|no dey stop).{0,20}bleed|bleed.{0,20}(won'?t stop|heavily|a lot|plenty)|blood dey (comot|flow|pour)|vomit(ing)? blood|coughing (up )?blood|blood in (my )?(vomit|stool)/i },
  { id: "pregnancy", test: /pregnan.{0,40}(bleed|blood|pain|no feel|not moving)|(bleed|blood).{0,40}pregnan/i },
  { id: "snake", test: /snake ?bite|bitten by (a )?snake|snake (don )?bite/i },
  { id: "poison", test: /poison|swallowed (a lot|too many|bleach|kerosene|chemical|pesticide|rat)|drank (kerosene|bleach|sniper|pesticide)|overdos/i },
  { id: "allergy", test: /(face|lips?|tongue|throat).{0,15}swoll|swelling of (the )?(face|lips?|tongue|throat)|anaphyla/i },
  { id: "selfharm", test: /(kill|end) (myself|my life)|suicid|want to die|self.?harm/i },
];

export function detectRedFlag(text) {
  const t = String(text || "");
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
