/**
 * Pia — CareChat's website assistant.
 * Answers visitor questions from this knowledge base (works with no server),
 * captures demo requests, and hands off to a human on WhatsApp.
 * When NEXT_PUBLIC_PIA_API is set, questions go to the Laravel endpoint first
 * (AI answers grounded in the same knowledge), with this file as the fallback.
 */
import { SITE } from "./site";

export interface PiaAnswer {
  text: string;
  chips?: string[];
  action?: "lead" | "human" | "demo" | "signup";
}

interface Entry {
  id: string;
  keys: string[];
  answer: PiaAnswer;
}

const p = SITE.phones.join(" or ");

export const KB: Entry[] = [
  {
    id: "what",
    keys: ["what is", "carechat", "about", "kya hai", "explain", "how does it work", "how it works", "product"],
    answer: {
      text: `CareChat is a WhatsApp front desk for clinics and hospitals. Patients message your clinic's WhatsApp number and our assistant books appointments, gives OPD tokens, sends reminders, shares prescriptions and reports, and hands anything medical to your staff. Your reception sees everything live on a dashboard.`,
      chips: ["Key features", "Pricing", "See live demo"],
    },
  },
  {
    id: "features",
    keys: ["feature", "features", "what can", "kya kya", "capabilities", "modules", "key features"],
    answer: {
      text: `Here's what clinics use most:\n• Booking on WhatsApp — doctor, date, time or token in a few taps\n• Live OPD queue — patients see "4 ahead, ~20 min" and get a "come now" alert\n• Voice notes in Hindi, Odia, Bengali, Tamil and more\n• Reminders that cut no-shows, with one-tap reschedule\n• "Doctor running late" message to every waiting patient in one tap\n• UPI booking fee inside WhatsApp\n• Prescriptions, reports and bills sent on WhatsApp\n• Owner's daily summary on WhatsApp`,
      chips: ["Pricing", "Languages", "Book a demo"],
    },
  },
  {
    id: "pricing",
    keys: ["price", "pricing", "cost", "charges", "plan", "plans", "kitna", "kitne", "daam", "rate", "fees", "subscription", "monthly", "rupees", "₹"],
    answer: {
      text: `Plans (per month, + GST):\n• Starter ₹1,499 — 1 doctor, 300 AI conversations\n• Clinic ₹3,499 — up to 5 doctors, 1,500 AI conversations, payments & campaigns\n• Hospital from ₹8,999 — unlimited doctors, branches, API\n\nWhatsApp message charges from Meta are passed on at cost. Annual billing gets 2 months free, and every plan starts with a 14-day free trial.`,
      chips: ["Start free trial", "Book a demo", "What's a conversation?"],
    },
  },
  {
    id: "conversation",
    keys: ["conversation", "ai conversation", "what's a conversation", "message charges", "meta charges", "whatsapp charges"],
    answer: {
      text: `An AI conversation is one patient chat handled by the assistant (for example a full booking). WhatsApp itself charges per message sent outside a chat the patient started — reminders cost roughly 12 paise each. We show the cost before any broadcast, so there are no surprises.`,
      chips: ["Pricing", "Book a demo"],
    },
  },
  {
    id: "trial",
    keys: ["trial", "free", "try", "start free", "start free trial", "sign up", "signup", "register"],
    answer: {
      text: `You get 14 days free, no card needed. Create your clinic account, add your doctors and timings, and you'll see your own live queue and WhatsApp inbox in about 2 minutes. Opening sign-up for you…`,
      action: "signup",
    },
  },
  {
    id: "demo",
    keys: ["demo", "book a demo", "show me", "meeting", "call me", "presentation", "dikhao"],
    answer: {
      text: `Happy to show you! You can open the live demo clinic right now, or book a 20-minute walkthrough with our team.`,
      chips: ["See live demo", "Book a walkthrough"],
    },
  },
  {
    id: "languages",
    keys: ["language", "languages", "hindi", "odia", "oriya", "bengali", "tamil", "telugu", "marathi", "bhasha", "regional", "voice", "voice note"],
    answer: {
      text: `Patients can type or send voice notes in Hindi, Odia, Bengali, Tamil, Telugu, Marathi, Kannada, Gujarati, Malayalam, English and Hinglish. The assistant replies in the same language.`,
      chips: ["Key features", "Book a demo"],
    },
  },
  {
    id: "setup",
    keys: ["setup", "set up", "how long", "time to start", "onboarding", "install", "go live", "implementation", "kitne din"],
    answer: {
      text: `Setup takes about a day:\n1. Connect your clinic's WhatsApp number (we guide you through Meta's sign-up)\n2. Add doctors, fees and timings\n3. Add FAQs like parking, insurance, lab hours\n4. Print the QR standee and go live\n\nWe do it with you on a call — no technical skills needed.`,
      chips: ["Do I need a new number?", "Book a demo"],
    },
  },
  {
    id: "number",
    keys: ["number", "new number", "same number", "existing number", "whatsapp business", "api", "business api", "green tick", "do i need a new number"],
    answer: {
      text: `You can use your clinic's existing number if it isn't already on the WhatsApp Business app, or take a new one. It runs on the official WhatsApp Business Platform, so it's approved by Meta and works on many staff screens at once.`,
      chips: ["Setup time", "Pricing"],
    },
  },
  {
    id: "queue",
    keys: ["queue", "token", "waiting", "opd", "crowd", "wait time", "now serving"],
    answer: {
      text: `Each doctor gets a live token queue. Reception taps "Call next", and every waiting patient can reply STATUS to see their position and wait time. When 3 patients are ahead, CareChat messages them to come in — so your waiting room stays calm.`,
      chips: ["See live demo", "Key features"],
    },
  },
  {
    id: "noshow",
    keys: ["no show", "no-show", "missed", "reminder", "reminders", "forget"],
    answer: {
      text: `Patients get a reminder the day before with Confirm / Reschedule / Cancel buttons, and a nudge 2 hours before. Cancelled slots free up instantly, and patients who miss twice are asked to pay the fee in advance.`,
      chips: ["Payments", "Book a demo"],
    },
  },
  {
    id: "payments",
    keys: ["payment", "payments", "upi", "razorpay", "advance", "online fee", "collect"],
    answer: {
      text: `You can ask for the consultation fee by UPI while booking. The patient pays inside WhatsApp, the slot is confirmed automatically, and money goes straight to your own account — CareChat never holds your funds.`,
      chips: ["Pricing", "Book a demo"],
    },
  },
  {
    id: "safety",
    keys: ["medical advice", "diagnose", "diagnosis", "safe", "safety", "emergency", "wrong", "doctor advice", "medicine"],
    answer: {
      text: `The assistant never diagnoses or suggests medicines. Medical questions, complaints and emergency words (like chest pain or breathlessness) are handed to your staff immediately, and emergencies get the 108 ambulance number right away.`,
      chips: ["Data privacy", "Key features"],
    },
  },
  {
    id: "privacy",
    keys: ["privacy", "data", "secure", "security", "dpdp", "consent", "hipaa", "where is data", "stored"],
    answer: {
      text: `Patient data is stored in India, encrypted, and visible only to your clinic's team. Patients give consent before anything is saved and can opt out anytime by replying STOP — built for India's DPDP Act.`,
      chips: ["Book a demo", "Pricing"],
    },
  },
  {
    id: "integrations",
    keys: ["integrate", "integration", "existing software", "hms", "emr", "practo", "software", "his", "google calendar", "api"],
    answer: {
      text: `CareChat works on its own, and also connects to your existing hospital or clinic software through our API — appointments, reports and bills flow both ways. Google Calendar sync is coming soon.`,
      chips: ["Hospitals", "Book a demo"],
    },
  },
  {
    id: "hospital",
    keys: ["hospital", "hospitals", "multi", "branch", "branches", "departments", "nursing home", "chain", "hospitals"],
    answer: {
      text: `For hospitals and nursing homes, one WhatsApp number can route patients by department, doctor or branch, with role-based access for each team. The Hospital plan includes branches, API access and priority support.`,
      chips: ["Pricing", "Book a walkthrough"],
    },
  },
  {
    id: "who",
    keys: ["who are you", "company", "picsoftware", "who made", "team", "contact", "address", "phone", "email", "office"],
    answer: {
      text: `CareChat is built by ${SITE.company}. Reach us at ${SITE.email} or ${p}.`,
      chips: ["Talk to a person", "Book a demo"],
    },
  },
  {
    id: "human",
    keys: ["human", "person", "agent", "talk to", "sales", "call", "representative", "baat", "talk to a person"],
    answer: {
      text: `Sure — our team will help you on WhatsApp. Tap below to start the chat, or call ${p}.`,
      action: "human",
    },
  },
];

const GREETINGS = ["hi", "hello", "hey", "hii", "namaste", "namaskar", "good morning", "good evening", "hola"];

export const WELCOME: PiaAnswer = {
  text: `Hi! I'm Pia 👋 I can tell you how CareChat helps clinics run their front desk on WhatsApp. What would you like to know?`,
  chips: ["What is CareChat?", "Pricing", "See live demo", "Book a demo"],
};

/** Map chip labels straight to an entry so taps are always exact. */
const CHIP: Record<string, string> = {
  "What is CareChat?": "what", "Key features": "features", Pricing: "pricing", "What's a conversation?": "conversation",
  "Start free trial": "trial", "Book a demo": "demo", Languages: "languages", "Setup time": "setup",
  "Do I need a new number?": "number", Payments: "payments", "Data privacy": "privacy", Hospitals: "hospital",
  "Talk to a person": "human",
};

export function answer(input: string): PiaAnswer {
  const raw = input.trim();
  if (raw === "See live demo") return { text: "Opening the demo clinic — you'll see the live queue, WhatsApp inbox and dashboard exactly as a clinic does.", action: "demo" };
  if (raw === "Book a walkthrough") return { text: "Great! I'll take a few details so the right person can call you.", action: "lead" };
  if (CHIP[raw]) return KB.find((e) => e.id === CHIP[raw])!.answer;

  const q = ` ${raw.toLowerCase().replace(/[?!.,]/g, " ")} `;
  if (GREETINGS.some((g) => q.trim() === g || q.startsWith(` ${g} `)) && q.trim().split(/\s+/).length <= 3) return WELCOME;
  if (/\b(thanks|thank you|dhanyavad|shukriya|ok thanks)\b/.test(q)) {
    return { text: "You're welcome! Anything else I can help with?", chips: ["Pricing", "Book a demo"] };
  }

  let best: Entry | null = null;
  let score = 0;
  for (const e of KB) {
    let s = 0;
    for (const k of e.keys) if (q.includes(` ${k} `) || (k.length > 4 && q.includes(k))) s += k.split(" ").length + (k.length > 6 ? 1 : 0);
    if (s > score) { score = s; best = e; }
  }
  if (best) return best.answer;

  return {
    text: "I'm not sure about that one. I can answer questions about CareChat's features, pricing, setup and data privacy — or connect you with our team.",
    chips: ["Key features", "Pricing", "Talk to a person"],
  };
}
