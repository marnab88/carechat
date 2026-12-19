"use client";

import {
  CalendarDays, CheckCheck, CircleCheck, Database, FileText, Inbox, Loader2, MessageCircle, Mic, Send, Settings, Ticket, Users,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

/* ---------------------------------------------------------------------------------------------
   A small, honest simulation of the CareChat inbox. Visitors can tap a sample message or type one;
   the clinic assistant answers the way it does on WhatsApp. Everything here is sample data.
---------------------------------------------------------------------------------------------- */

type Msg = { id: number; from: "patient" | "bot"; text: string; buttons?: string[]; picked?: string; pdf?: boolean; time: string };
type Step =
  | { from: "patient"; text: string; status?: string }
  | { from: "bot"; text: string; buttons?: string[]; pdf?: boolean; status?: string; done?: string; tag?: string };
type Scenario = { key: string; chip: string; steps: Step[] };

const SCENARIOS: Scenario[] = [
  {
    key: "book",
    chip: "Book an appointment with a doctor",
    steps: [
      { from: "patient", text: "Hi, I want to book an appointment with a doctor for tomorrow" },
      { from: "bot", text: "Namaste 🙏 Which doctor would you like to see?", buttons: ["Dr. Ananya Mishra · General", "Dr. Rohan Patnaik · Child", "Dr. Sneha Das · Dental"] },
      { from: "patient", text: "Dr. Ananya Mishra · General", status: "Checking Dr. Ananya Mishra's open times" },
      { from: "bot", text: "Dr. Ananya Mishra has these times tomorrow:", buttons: ["10:30 AM", "11:00 AM", "5:30 PM"] },
      { from: "patient", text: "11:00 AM" },
      { from: "bot", text: "Who is the appointment for?", buttons: ["Myself", "Family member"] },
      { from: "patient", text: "Myself", status: "Booking token 7 for Kamala Devi" },
      {
        from: "bot",
        text: "✅ Booked · Token 7\nTomorrow 11:00 AM with Dr. Ananya Mishra.\nFee ₹500 — pay now or at the clinic. I'll remind you at 9:00 AM.",
        buttons: ["Pay ₹500 by UPI"],
        done: "Saved · Token 7 added to Dr. Ananya Mishra's queue",
        tag: "Appointment booked",
      },
    ],
  },
  {
    key: "queue",
    chip: "What's my token status?",
    steps: [
      { from: "patient", text: "What's my token status?", status: "Reading the live queue · OPD 1" },
      { from: "bot", text: "Dr. Ananya Mishra is now seeing token 4. You're token 7 — 3 ahead, about 24 min.\nI'll message you when it's time to leave home.", done: "Queue update sent", tag: "Token 7 · 3 ahead" },
    ],
  },
  {
    key: "timings",
    chip: "What are the clinic timings?",
    steps: [
      { from: "patient", text: "What are the clinic timings?" },
      { from: "bot", text: "We're open every day, 10:00 AM–1:30 PM and 5:00–8:30 PM. Sunday evening is closed.\nShall I book a time for you?", buttons: ["Book appointment"], tag: "Timings shared" },
    ],
  },
  {
    key: "report",
    chip: "Can I get my blood test report?",
    steps: [
      { from: "patient", text: "Can I get my blood test report?", status: "Finding Kamala Devi's latest report" },
      { from: "bot", text: "Here is your report from Tuesday. Please show it to Dr. Ananya at your next visit.", pdf: true, done: "Report sent · CBC_Report.pdf", tag: "Report sent" },
    ],
  },
];

const FALLBACK: Step = {
  from: "bot",
  text: "I can book appointments, tell you your token status, share timings and send reports. What would you like to do?",
  buttons: ["Book appointment", "My token status", "Clinic timings"],
};

function pickScenario(text: string): Scenario | null {
  const t = text.toLowerCase();
  if (/(book|appoint|doctor|dr\.?|consult|slot|milna|dikhana)/.test(t)) return SCENARIOS[0];
  if (/(token|queue|turn|wait|number|kitna)/.test(t)) return SCENARIOS[1];
  if (/(time|timing|open|close|hour|kab)/.test(t)) return SCENARIOS[2];
  if (/(report|test|result|lab|pdf)/.test(t)) return SCENARIOS[3];
  return null;
}

const OTHERS = [
  { i: "RS", name: "Rakesh Sahoo", time: "2m", text: "🎤 Voice note · Odia", tag: "Booked by voice", tone: "pulse" },
  { i: "IK", name: "Imran Khan", time: "9m", text: "Is this medicine safe with…", tag: "Needs staff", tone: "coral" },
  { i: "PS", name: "Pooja Sharma", time: "14m", text: "Token 8 · 3 ahead", tag: "", tone: "" },
  { i: "SB", name: "Sunita Behera", time: "1h", text: "Thank you, see you Thursday", tag: "", tone: "" },
];

function clock() {
  return new Date().toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }).toUpperCase();
}

export function HeroSimulator() {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [typing, setTyping] = useState(false);
  const [status, setStatus] = useState<{ text: string; busy: boolean }>({ text: "Live · watching WhatsApp", busy: false });
  const [tag, setTag] = useState<string>("New patient");
  const [booked, setBooked] = useState(false);
  const [toast, setToast] = useState(false);
  const [input, setInput] = useState("");
  const [running, setRunning] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const idRef = useRef(0);
  const logRef = useRef<HTMLDivElement>(null);
  const reduced = useRef(false);

  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  const later = (ms: number, fn: () => void) => { timers.current.push(setTimeout(fn, reduced.current ? 0 : ms)); };

  const play = useCallback((sc: Scenario | null, ownText?: string, fresh = true) => {
    clear();
    setRunning(true);
    setTyping(false);
    if (fresh) { setMsgs([]); setBooked(false); setToast(false); setTag("New patient"); }
    let steps: Step[] = sc ? sc.steps : [{ from: "patient", text: ownText ?? "" }, FALLBACK];
    if (sc && ownText) steps = [{ from: "patient", text: ownText }, ...sc.steps.slice(1)];
    let t = fresh ? 350 : 150;
    steps.forEach((s, idx) => {
      const isPatient = s.from === "patient";
      if (isPatient) {
        // the patient taps the button they were offered, then their reply appears
        later(t, () => {
          setMsgs((m) => {
            const last = m[m.length - 1];
            if (idx > 0 && last?.buttons?.includes(s.text)) return [...m.slice(0, -1), { ...last, picked: s.text }];
            return m;
          });
        });
        t += idx > 0 ? 450 : 0;
        later(t, () => {
          setMsgs((m) => [...m, { id: ++idRef.current, from: "patient", text: s.text, time: clock() }]);
          if (s.status) setStatus({ text: s.status, busy: true });
        });
        t += 500;
      } else {
        later(t, () => setTyping(true));
        t += 1050;
        later(t, () => {
          setTyping(false);
          setMsgs((m) => [...m, { id: ++idRef.current, from: "bot", text: s.text, buttons: s.buttons, pdf: s.pdf, time: clock() }]);
          if (s.done) { setStatus({ text: s.done, busy: false }); if (sc?.key === "book") { setBooked(true); setToast(true); later(4500, () => setToast(false)); } }
          else setStatus((st) => (st.busy ? st : { text: "Live · watching WhatsApp", busy: false }));
          if (s.tag) setTag(s.tag);
        });
        t += 1200;
      }
    });
    later(t, () => setRunning(false));
  }, []);

  useEffect(() => {
    reduced.current = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const start = setTimeout(() => play(SCENARIOS[0]), 700);
    return () => { clearTimeout(start); clear(); };
  }, [play]);

  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: reduced.current ? "auto" : "smooth" });
  }, [msgs, typing]);

  function send(text: string) {
    const v = text.trim();
    if (!v) return;
    setInput("");
    play(pickScenario(v), v, true);
  }

  function tapButton(label: string) {
    if (running) return;
    const map: Record<string, Scenario> = {
      "Book appointment": SCENARIOS[0], "My token status": SCENARIOS[1], "Clinic timings": SCENARIOS[2],
    };
    const sc = map[label] ?? pickScenario(label);
    play(sc, label, true);
  }

  const last = msgs[msgs.length - 1];

  return (
    <div className="relative mx-auto w-full min-w-0 max-w-[640px]">
      {/* Status bar */}
      <div className="relative z-10 flex items-center gap-3 rounded-2xl bg-white/90 px-3 py-2.5 shadow-[0_10px_30px_-18px_rgba(12,42,49,0.35)] ring-1 ring-ink-100 backdrop-blur">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-pulse-100">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/carechat-mark.png" alt="" className="h-6 w-6" />
        </span>
        <span className="shrink-0 leading-tight">
          <span className="block text-[13px] font-semibold">Sunrise Clinic</span>
          <span className="flex items-center gap-1 text-[11px] font-semibold text-pulse-700"><span className="live-dot h-1.5 w-1.5 rounded-full bg-pulse-500" />Connected</span>
        </span>
        <span className="mx-1 h-7 w-px bg-ink-100" aria-hidden />
        <span className="flex min-w-0 items-center gap-1.5 text-[12.5px] text-ink-700" aria-live="polite">
          {status.busy ? <Loader2 size={14} className="shrink-0 animate-spin text-pulse-600" aria-hidden />
            : status.text.startsWith("Live") ? <Database size={14} className="shrink-0 text-ink-300" aria-hidden />
              : <CircleCheck size={14} className="shrink-0 text-pulse-600" aria-hidden />}
          <span className={`truncate ${!status.busy && !status.text.startsWith("Live") ? "font-medium text-pulse-700" : ""}`}>{status.text}</span>
        </span>
      </div>

      {/* Window */}
      <span className="absolute right-5 top-[58px] z-30 rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-ink-500 ring-1 ring-ink-100">Simulator · sample data</span>
      <div className="relative mt-3 overflow-hidden rounded-[22px] bg-white shadow-[0_40px_90px_-40px_rgba(12,42,49,0.45)] ring-1 ring-ink-100">
                <div className="flex h-[470px]">
          {/* Rail */}
          <nav className="hidden w-[52px] shrink-0 flex-col items-center gap-3 border-r border-ink-100 bg-paper py-3 sm:flex" aria-hidden>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/carechat-mark.png" alt="" className="h-7 w-7" />
            {[Inbox, Ticket, CalendarDays, Users, Settings].map((I, n) => (
              <span key={n} className={`grid h-8 w-8 place-items-center rounded-lg ${n === 0 ? "bg-white text-ink-900 ring-1 ring-ink-100" : "text-ink-500"}`}><I size={16} /></span>
            ))}
          </nav>

          {/* Conversation list */}
          <div className="hidden w-[205px] shrink-0 flex-col border-r border-ink-100 md:flex">
            <div className="flex items-center justify-between px-3.5 py-3">
              <span className="text-[13.5px] font-semibold">WhatsApp inbox</span>
              <span className="flex items-center gap-1 rounded-md bg-pulse-600 px-1.5 py-0.5 text-[10.5px] font-semibold text-white"><MessageCircle size={11} aria-hidden />New</span>
            </div>
            <ul className="text-[12px]">
              <li className="border-y border-ink-100 bg-pulse-100/60 px-3.5 py-2.5">
                <div className="flex items-center gap-2">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white text-[10px] font-bold text-pulse-700 ring-1 ring-pulse-500/30">KD</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex justify-between"><span className="font-semibold">Kamala Devi</span><span className="text-[10px] text-ink-500">now</span></span>
                    <span className="block truncate text-ink-500">{last ? last.text.split("\n")[0] : "Hi, I want to book…"}</span>
                  </span>
                </div>
                <span className={`ml-9 mt-1 inline-block rounded border px-1.5 text-[10px] font-semibold ${booked ? "border-pulse-500/50 text-pulse-700" : "border-[#3b82c4]/40 text-[#2f6fa8]"}`}>{tag}</span>
              </li>
              {OTHERS.map((o) => (
                <li key={o.name} className="border-b border-ink-100 px-3.5 py-2.5">
                  <div className="flex items-center gap-2">
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ink-100/70 text-[10px] font-bold text-ink-700">{o.i}</span>
                    <span className="min-w-0 flex-1">
                      <span className="flex justify-between"><span className="font-semibold">{o.name}</span><span className="text-[10px] text-ink-500">{o.time}</span></span>
                      <span className="block truncate text-ink-500">{o.text}</span>
                    </span>
                  </div>
                  {o.tag && <span className={`ml-9 mt-1 inline-block rounded border px-1.5 text-[10px] font-semibold ${o.tone === "coral" ? "border-coral-600/40 text-coral-600" : "border-pulse-500/50 text-pulse-700"}`}>{o.tag}</span>}
                </li>
              ))}
            </ul>
          </div>

          {/* Chat */}
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex items-center gap-2.5 border-b border-ink-100 px-4 py-2.5">
              <span className="relative grid h-8 w-8 place-items-center rounded-full bg-pulse-100 text-[11px] font-bold text-pulse-700">
                KD<span className="absolute -bottom-0.5 -right-0.5 grid h-3.5 w-3.5 place-items-center rounded-full bg-[#25d366] ring-2 ring-white"><MessageCircle size={7} className="text-white" aria-hidden /></span>
              </span>
              <span className="leading-tight">
                <span className="block text-[13.5px] font-semibold">Kamala Devi</span>
                <span className="block text-[11px] text-ink-500">+91 98••• •4821 · WhatsApp</span>
              </span>
            </div>
            <div ref={logRef} className="chat-wall flex flex-1 flex-col gap-2 overflow-y-auto px-3 py-3 scrollbar-thin" role="log" aria-live="polite" aria-label="Sample WhatsApp conversation">
              <div className="flex-1" />
              {msgs.map((m) => (
                <div key={m.id} className={`animate-bubble flex ${m.from === "patient" ? "justify-start" : "justify-end"}`}>
                  <div className={`max-w-[85%] rounded-2xl px-3 py-2 text-[12.5px] leading-snug ${m.from === "patient" ? "rounded-tl-md bg-white text-ink-900 shadow-[0_1px_0_rgba(12,42,49,0.08)]" : "rounded-tr-md bg-[#dff3ea] text-ink-900"}`}>
                    {m.from === "bot" && (
                      <span className="mb-1 flex items-center gap-1 text-[10px] font-semibold text-pulse-700">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src="/brand/carechat-mark.png" alt="" className="h-3 w-3" />AI assistant <span className="text-ink-300">|</span> CareChat
                      </span>
                    )}
                    <span className="whitespace-pre-line">{m.text}</span>
                    {m.pdf && (
                      <span className="mt-2 flex items-center gap-2 rounded-lg bg-white px-2.5 py-2">
                        <FileText size={18} className="text-coral-600" aria-hidden />
                        <span><span className="block text-[12px] font-semibold">CBC_Report.pdf</span><span className="block text-[10px] text-ink-500">2 pages</span></span>
                      </span>
                    )}
                    {m.buttons && (
                      <span className={`mt-2 grid gap-1.5 ${m.buttons.length === 3 && m.buttons[0].length < 10 ? "grid-cols-3" : ""}`}>
                        {m.buttons.map((b) => (
                          <button key={b} type="button" onClick={() => tapButton(b)} disabled={running}
                            className={`min-h-7 rounded-lg px-2 py-1 text-[11.5px] font-semibold transition ${m.picked === b ? "bg-pulse-600 text-white" : "bg-white text-pulse-700 ring-1 ring-pulse-500/30 enabled:hover:bg-pulse-100"}`}>
                            {b}
                          </button>
                        ))}
                      </span>
                    )}
                    <span className="mt-0.5 flex items-center justify-end gap-1 text-[9.5px] text-ink-500">{m.time}{m.from === "bot" && <CheckCheck size={11} className="text-[#3b9be0]" aria-hidden />}</span>
                  </div>
                </div>
              ))}
              {typing && (
                <div className="flex justify-end" aria-label="Assistant is typing">
                  <span className="flex gap-1 rounded-2xl rounded-tr-md bg-[#dff3ea] px-3 py-2.5">
                    <span className="typing-dot h-1.5 w-1.5 rounded-full bg-pulse-600" /><span className="typing-dot h-1.5 w-1.5 rounded-full bg-pulse-600" /><span className="typing-dot h-1.5 w-1.5 rounded-full bg-pulse-600" />
                  </span>
                </div>
              )}
            </div>
            <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex items-center gap-2 border-t border-ink-100 bg-white px-3 py-2.5">
              <label htmlFor="sim-input" className="sr-only">Type a message as a patient</label>
              <input id="sim-input" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Type as a patient, e.g. book Dr. Ananya"
                className="h-9 min-w-0 flex-1 rounded-lg bg-paper px-3 text-[12.5px] outline-none ring-1 ring-ink-100 placeholder:text-ink-300 focus:ring-pulse-500" />
              <button type="submit" className="flex h-9 items-center gap-1.5 rounded-lg bg-pulse-600 px-3 text-[12.5px] font-semibold text-white hover:bg-pulse-700">
                <Send size={13} aria-hidden />Send
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Voice note card */}
      <div className="hero-reveal absolute bottom-24 left-3 z-20 hidden w-[240px] rounded-2xl bg-ink-900 p-3 text-white shadow-[0_30px_60px_-25px_rgba(7,28,33,0.8)] lg:block" style={{ animationDelay: "1200ms" }}>
        <div className="flex items-center gap-2.5 rounded-xl bg-white/5 px-2.5 py-2">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-white/10"><Mic size={15} aria-hidden /></span>
          <span className="leading-tight"><span className="block text-[12.5px] font-semibold">Voice note · Rakesh Sahoo</span><span className="text-[10.5px] text-pulse-500">Odia · 0:09</span></span>
        </div>
        <p className="mt-2 rounded-xl bg-white/5 px-2.5 py-2 text-[11.5px] leading-snug"><span className="block text-[9.5px] font-bold uppercase tracking-wide text-coral-100">Patient said</span>“Is Dr. Das free on Saturday morning?”</p>
        <p className="mt-2 rounded-xl bg-white/5 px-2.5 py-2 text-[11.5px] leading-snug"><span className="block text-[9.5px] font-bold uppercase tracking-wide text-pulse-500">CareChat replied</span>Yes — booked Sat 10:30 AM, token 3. Sent in Odia.</p>
      </div>

      {/* Booked toast */}
      <div className={`absolute -right-5 top-[118px] z-20 hidden items-center gap-3 rounded-2xl bg-white px-3.5 py-3 shadow-[0_24px_50px_-22px_rgba(12,42,49,0.5)] ring-1 ring-ink-100 transition-all duration-500 lg:flex ${toast ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0"}`} aria-hidden={!toast}>
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-ink-900 font-display text-[15px] font-extrabold text-amber-led tabular">7</span>
        <span className="leading-tight"><span className="block text-[12.5px] font-semibold">Added to reception screen</span><span className="block text-[11px] text-ink-500">Dr. Ananya Mishra · Tomorrow 11:00 AM</span></span>
      </div>

      {/* Try it */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="text-[12.5px] font-semibold text-ink-500">Try a message:</span>
        {SCENARIOS.map((s) => (
          <button key={s.key} type="button" onClick={() => play(s)}
            className="rounded-full bg-white px-3 py-1.5 text-[12.5px] font-medium text-ink-900 ring-1 ring-ink-100 transition hover:ring-pulse-500 hover:text-pulse-700">
            {s.chip}
          </button>
        ))}
      </div>
    </div>
  );
}
