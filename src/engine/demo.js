// Scripted walkthrough used for offline demos (add ?demo to the address, or it is
// used automatically when no live service is available in the shared demo page).
// It ignores what the user types and plays a fixed, medically conservative flow.

const FLOWS = {
  myself: [
    {
      kind: "question",
      message:
        "I'm sorry you're not feeling well. Let me ask a few questions.\n\nOn a scale of 1 to 10, how bad is the headache? And have you been able to check your temperature?",
      replies: ["About 7 out of 10", "No thermometer"],
    },
    {
      kind: "question",
      message:
        "Thank you. A few more questions:\n\n1. Any joint or muscle pain, or pain behind the eyes?\n2. Any vomiting or loss of appetite?\n3. Have you been bitten by mosquitoes or travelled recently?\n4. Are you taking any medicine now?",
      replies: ["Yes to joint pain", "No medicine yet"],
    },
    {
      kind: "result",
      tier: "urgent",
      headline: "See a doctor within 24 hours",
      summary:
        "High fever, a strong headache, joint pain and sweating at night, together with mosquito exposure, can be malaria or a similar illness. Only a test can tell, so you should be checked today.",
      actions: [
        "Visit the nearest clinic or hospital within 24 hours and ask for a malaria test",
        "Take paracetamol for fever and pain, at the dose on the label",
        "Avoid aspirin and ibuprofen until a doctor has checked you",
        "Drink plenty of fluids such as water, ORS or light soup, and rest",
      ],
      ask_doctor_about: ["Malaria", "Typhoid fever", "Dengue"],
      watch_for: ["Confusion or extreme sleepiness", "Repeated vomiting", "Stiff neck or a rash", "Trouble breathing"],
      symptoms: ["fever", "headache", "joint pain", "night sweats"],
    },
  ],
  child: [
    {
      kind: "question",
      message:
        "I understand how worrying this is. A few questions first.\n\nHow old is your child, and how often has the vomiting happened today?",
      replies: ["4 years old", "3 or 4 times today"],
    },
    {
      kind: "question",
      message:
        "Thank you. Please tell me:\n\n1. Has she had diarrhoea or watery stool?\n2. Can she still drink water?\n3. Is there any rash?\n4. Is anyone nearby sick in the same way?",
      replies: ["Diarrhoea, drinks a little", "No rash"],
    },
    {
      kind: "result",
      tier: "urgent",
      headline: "See a doctor within 24 hours",
      summary:
        "Fever, vomiting and loose stool in a young child, with a similar case nearby, can point to an infection such as typhoid or a stomach bug. Young children can lose fluid quickly, so she should be seen today.",
      actions: [
        "Take your child to the nearest clinic or hospital within 24 hours",
        "Give small, frequent sips of ORS or clean water",
        "Ask the pharmacist or clinic for a fever medicine dose that matches her weight",
        "Keep her resting and offer light food when she is ready",
      ],
      ask_doctor_about: ["A stomach infection", "Typhoid fever", "Dehydration"],
      watch_for: ["She cannot drink or keeps vomiting everything", "Sunken eyes or no urine for 8 hours", "Very sleepy or hard to wake", "Stiff neck or a rash"],
      symptoms: ["fever", "vomiting", "diarrhea"],
    },
  ],
  other: [
    {
      kind: "question",
      message:
        "This could be serious, so I need a few quick answers.\n\n1. When did the chest tightness start?\n2. Does the pain spread to the arm, jaw or back?\n3. Any heart disease, high blood pressure or diabetes?\n4. Is she sweating or looking pale?",
      replies: ["About 2 hours ago", "Pain goes to left arm"],
    },
    {
      kind: "result",
      tier: "emergency",
      headline: "Go to the hospital now",
      summary:
        "Chest tightness that spreads to the left arm, with sweating and a history of high blood pressure at age 62, can be a heart attack. This needs emergency care right now.",
      actions: [
        "Call 112 or take her to the nearest hospital immediately",
        "Do not let her walk about. Keep her sitting or lying down",
        "Ask the 112 operator or a health worker whether she should chew an aspirin",
        "Loosen tight clothing and keep her calm until help arrives",
        "Do not give her food or drink",
      ],
      ask_doctor_about: ["A heart attack", "A blood pressure emergency"],
      watch_for: [],
      symptoms: ["chest tightness", "shortness of breath", "sweating"],
    },
  ],
};

const wait = (ms, signal) =>
  new Promise((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(t);
      reject(new DOMException("aborted", "AbortError"));
    });
  });

export async function demoTurn({ ctx, messages, signal }) {
  await wait(1100 + Math.random() * 700, signal);
  const flow = FLOWS[ctx.who] || FLOWS.myself;
  const userTurns = messages.filter((m) => m.role === "user").length;
  return flow[Math.min(userTurns - 1, flow.length - 1)];
}
