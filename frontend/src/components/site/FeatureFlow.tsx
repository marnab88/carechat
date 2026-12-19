"use client";

import {
  AlertTriangle, ArrowRight, BellRing, CalendarCheck, CheckCheck, FileText, IndianRupee, Megaphone, Phone, ShieldCheck, Ticket, Zap,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Bubble, ChatButton } from "./Mockups";

/* Feature explorer: each automation plays on a phone, with its trigger → action → result. Sample data. */

const STEP_MS = 5000;

type Feature = {
  icon: typeof CalendarCheck;
  anim: string; // icon animation while active
  title: string;
  text: string;
  flow: [string, string, string];
  scene: ReactNode;
};

function Note({ at, children, tone = "pulse" }: { at: number; children: ReactNode; tone?: "pulse" | "coral" }) {
  return (
    <p className={`hero-reveal mx-auto flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11.5px] font-semibold ring-1 ${tone === "coral" ? "text-coral-600 ring-coral-600/30" : "text-pulse-700 ring-pulse-500/30"}`} style={{ animationDelay: `${at}ms` }}>
      {children}
    </p>
  );
}

const FEATURES: Feature[] = [
  {
    icon: CalendarCheck, anim: "icon-pop", title: "Booking in a few taps",
    text: "Patients pick the doctor, the day and a time or token inside WhatsApp — for themselves or a family member.",
    flow: ["Patient says “book”", "Shows doctors and free times", "Token booked"],
    scene: (
      <>
        <Bubble me time="9:41 PM" delay={150}>Book for my mother</Bubble>
        <Bubble delay={800}>Which doctor?<span className="mt-2 grid gap-1.5"><ChatButton>Dr. Ananya Mishra · General</ChatButton><ChatButton strong>Dr. Rohan Patnaik · Child</ChatButton></span></Bubble>
        <Bubble me delay={1700}>Dr. Rohan Patnaik · Child</Bubble>
        <Bubble time="9:42 PM" delay={2500}><b>✅ Booked · Token 12</b><br />Tomorrow 10:30 AM for Kamala Devi.</Bubble>
      </>
    ),
  },
  {
    icon: Ticket, anim: "icon-bob", title: "Live OPD queue on their phone",
    text: "Every patient sees how many are ahead and roughly how long, and gets a message to come in when 3 are left.",
    flow: ["Reception calls next", "Live position sent", "Patient arrives on time"],
    scene: (
      <>
        <Bubble delay={150}>Now serving <b>14</b> · you&apos;re token <b>18</b>
          <span className="mt-2 flex gap-1" aria-hidden>
            {[14, 15, 16, 17, 18].map((n) => <span key={n} className={`grid h-7 flex-1 place-items-center rounded-md text-[11px] font-bold tabular ${n === 14 ? "bg-ink-900 text-amber-led" : n === 18 ? "bg-pulse-500 text-white" : "bg-paper text-ink-500"}`}>{n}</span>)}
          </span>
        </Bubble>
        <Bubble delay={1300}>🚶 3 ahead of you — please leave home now.</Bubble>
        <Bubble me time="11:12 AM" delay={2300}>On my way 👍</Bubble>
      </>
    ),
  },
  {
    icon: BellRing, anim: "icon-ring", title: "Fewer no-shows",
    text: "A confirm-or-reschedule reminder the day before and a nudge two hours before. Freed slots go to the next patient.",
    flow: ["Day before the visit", "Confirm or reschedule asked", "Slot kept or freed"],
    scene: (
      <>
        <Bubble delay={150}><span className="flex items-center gap-1 font-semibold"><BellRing size={13} aria-hidden /> Reminder</span>Your visit with Dr. Rohan Patnaik is tomorrow at 10:30 AM.<span className="mt-2 grid grid-cols-2 gap-1.5"><ChatButton strong>Confirm</ChatButton><ChatButton>Reschedule</ChatButton></span></Bubble>
        <Bubble me delay={1500}>Confirm</Bubble>
        <Bubble time="6:02 PM" delay={2300}>Thank you! See you tomorrow at 10:30 AM 🙏</Bubble>
      </>
    ),
  },
  {
    icon: Megaphone, anim: "icon-shake", title: "Doctor running late?",
    text: "One tap from reception updates every waiting patient and lets them keep or move their slot.",
    flow: ["Doctor marked 30 min late", "Every waiting patient told", "No crowd at the desk"],
    scene: (
      <>
        <Bubble delay={150}><span className="flex items-center gap-1 font-semibold"><Megaphone size={13} aria-hidden /> Update from Sunrise Clinic</span>Dr. Mishra is running 30 min late. New time ~12:45 PM.<span className="mt-2 grid grid-cols-2 gap-1.5"><ChatButton strong>Keep my slot</ChatButton><ChatButton>Reschedule</ChatButton></span></Bubble>
        <Note at={1400}>Sent to 18 waiting patients <CheckCheck size={13} className="text-[#3b9be0]" aria-hidden /></Note>
        <Bubble me time="12:16 PM" delay={2300}>Keep my slot</Bubble>
      </>
    ),
  },
  {
    icon: IndianRupee, anim: "icon-flip", title: "Fee by UPI while booking",
    text: "Collect the consultation fee in the chat. The money goes to your account and the slot confirms itself.",
    flow: ["Booking made", "UPI link sent", "Paid and confirmed"],
    scene: (
      <>
        <Bubble delay={150}>Consultation fee ₹500. Pay now to confirm your slot.<span className="mt-2 grid"><ChatButton strong>Pay ₹500 by UPI</ChatButton></span></Bubble>
        <div className="hero-reveal mx-auto flex w-[78%] items-center gap-3 rounded-2xl bg-white p-3 ring-1 ring-ink-100" style={{ animationDelay: "1300ms" }}>
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-pulse-100 text-pulse-700"><IndianRupee size={17} aria-hidden /></span>
          <span className="flex-1"><span className="block text-[11px] text-ink-500">UPI · Sunrise Clinic</span><span className="block font-display text-[18px] font-bold tabular">₹500</span></span>
          <span className="rounded-full bg-pulse-100 px-2 py-0.5 text-[11px] font-semibold text-pulse-700">Paid</span>
        </div>
        <Bubble time="10:05 AM" delay={2300}>✅ Payment received. Your slot is confirmed.</Bubble>
      </>
    ),
  },
  {
    icon: FileText, anim: "icon-bob", title: "Reports, Rx and bills",
    text: "Lab reports and prescriptions reach the patient's WhatsApp the moment they're ready.",
    flow: ["Report uploaded", "Sent on WhatsApp", "No “resend” calls"],
    scene: (
      <>
        <Bubble time="4:58 PM" delay={150}>Your blood test report is ready.
          <span className="mt-2 flex items-center gap-2.5 rounded-lg bg-paper px-2.5 py-2">
            <FileText size={20} className="text-coral-600" aria-hidden />
            <span><span className="block text-[12.5px] font-semibold">CBC_Report.pdf</span><span className="block text-[10.5px] text-ink-500">2 pages</span></span>
          </span>
        </Bubble>
        <Bubble me time="5:01 PM" delay={1500}>Got it, thank you doctor 🙏</Bubble>
      </>
    ),
  },
  {
    icon: ShieldCheck, anim: "icon-pop", title: "Never plays doctor",
    text: "No medical advice. Symptoms go to your staff with the full chat, and emergency words bring up 108 at once.",
    flow: ["Emergency words detected", "108 shown, staff alerted", "A person takes over"],
    scene: (
      <>
        <Bubble me delay={150}>Papa ko chest pain ho raha hai</Bubble>
        <Bubble delay={900} className="!bg-coral-100"><span className="flex items-center gap-1 font-semibold text-coral-600"><AlertTriangle size={13} aria-hidden /> This may be an emergency</span>Call 108 now. Our staff has been alerted and will call you.</Bubble>
        <Note at={2000} tone="coral"><Phone size={12} aria-hidden /> Reception alerted · calling back</Note>
      </>
    ),
  },
];

export function FeatureFlow() {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [cycle, setCycle] = useState(0);
  const [bar, setBar] = useState(0);
  const reduced = useRef(false);

  useEffect(() => { reduced.current = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false; }, []);
  useEffect(() => {
    if (paused || reduced.current) return;
    const t = setTimeout(() => { setI((x) => (x + 1) % FEATURES.length); setCycle((c) => c + 1); setBar((b) => b + 1); }, STEP_MS);
    return () => clearTimeout(t);
  }, [i, paused, bar]);

  const go = (n: number) => { setI(n); setCycle((c) => c + 1); setBar((b) => b + 1); };
  const resume = () => { setPaused(false); setBar((b) => b + 1); };
  const f = FEATURES[i];

  return (
    <div className="grid items-start gap-10 lg:grid-cols-[1fr_1.05fr]" onMouseEnter={() => setPaused(true)} onMouseLeave={resume}>
      {/* Feature list */}
      <ul className="grid gap-2" role="tablist" aria-label="CareChat automations" aria-orientation="vertical">
        {FEATURES.map((x, n) => {
          const I = x.icon;
          const on = n === i;
          return (
            <li key={x.title}>
              <button type="button" role="tab" aria-selected={on} onClick={() => go(n)}
                className={`group relative w-full overflow-hidden rounded-2xl px-4 py-3.5 text-left transition-all duration-300 ${on ? "bg-white shadow-[0_18px_40px_-24px_rgba(12,42,49,0.5)] ring-1 ring-pulse-500/40" : "hover:bg-white/60"}`}>
                <span className="flex items-center gap-4">
                  <span className="relative grid h-12 w-12 shrink-0 place-items-center">
                    {on && <span className="absolute inset-0 animate-ping rounded-2xl bg-pulse-500/25 [animation-duration:1.8s]" aria-hidden />}
                    <span className={`relative grid h-12 w-12 place-items-center rounded-2xl transition-colors duration-300 ${on ? "bg-[linear-gradient(140deg,#16c07a,#0f7a5f)] text-white shadow-[0_10px_24px_-10px_rgba(31,181,143,0.9)]" : "bg-white text-ink-500 ring-1 ring-ink-100 group-hover:text-pulse-700"}`}>
                      <I size={22} className={on ? x.anim : ""} aria-hidden />
                    </span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`block font-display text-[18px] font-bold leading-tight ${on ? "text-ink-900" : "text-ink-700"}`}>{x.title}</span>
                    <span className={`grid transition-all duration-300 ${on ? "mt-1 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
                      <span className="overflow-hidden text-[14.5px] leading-relaxed text-ink-700">{x.text}</span>
                    </span>
                  </span>
                </span>
                {on && (
                  <span className="absolute inset-x-4 bottom-0 h-[3px] overflow-hidden rounded-full bg-ink-100/70" aria-hidden>
                    <span key={bar} className="progress-fill block h-full bg-pulse-500" style={{ animationDuration: `${STEP_MS}ms`, animationPlayState: paused ? "paused" : "running" }} />
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>

      {/* Automation stage */}
      <div className="relative lg:sticky lg:top-28">
        <div aria-hidden className="pointer-events-none absolute -inset-6 rounded-[40px] bg-[radial-gradient(closest-side,rgba(22,192,122,0.22),transparent)]" />
        <div className="relative overflow-hidden rounded-[32px] bg-ink-900 p-5 text-white shadow-[0_40px_90px_-40px_rgba(12,42,49,0.85)] ring-1 ring-ink-800 sm:p-6">
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.05)_1px,transparent_1px)] [background-size:18px_18px]" />

          {/* Trigger → action → result */}
          <div key={`flow-${i}-${cycle}`} className="relative grid grid-cols-1 items-center justify-items-stretch gap-2 sm:grid-cols-[1fr_auto_1fr_auto_1fr]" aria-label="How this automation runs">
            {f.flow.map((s, n) => (
              <FlowStep key={s} n={n} text={s} last={n === 2} />
            ))}
          </div>

          {/* Phone */}
          <div className="relative mx-auto mt-6 w-full max-w-[330px] rounded-[34px] bg-[#0b1d21] p-2 ring-1 ring-white/10">
            <div className="overflow-hidden rounded-[27px]">
              <div className="flex items-center gap-2.5 bg-[#0f4c49] px-4 py-3">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-white">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/brand/carechat-mark.png" alt="" className="h-6 w-6" />
                </span>
                <span className="leading-tight"><span className="block text-[13.5px] font-semibold">Sunrise Clinic</span><span className="block text-[10.5px] text-white/70">clinic assistant · online</span></span>
                <span className="ml-auto flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-pulse-500"><Zap size={11} aria-hidden />Auto</span>
              </div>
              <div key={`scene-${i}-${cycle}`} className="chat-wall flex h-[330px] flex-col justify-end gap-2 px-3 py-3" aria-live="polite">
                {f.scene}
              </div>
            </div>
          </div>
          <p className="relative mt-4 text-center text-[11px] text-ink-300">Simulation · sample data</p>
        </div>
      </div>
    </div>
  );
}

function FlowStep({ n, text, last }: { n: number; text: string; last: boolean }) {
  const label = ["Trigger", "CareChat", "Result"][n];
  const delay = n * 900;
  return (
    <>
      <div className="hero-reveal min-w-0 rounded-2xl bg-white/[0.06] px-3 py-2.5 ring-1 ring-white/10" style={{ animationDelay: `${delay}ms` }}>
        <span className={`block text-[10px] font-bold uppercase tracking-wide ${n === 2 ? "text-amber-led" : n === 1 ? "text-pulse-500" : "text-ink-300"}`}>{label}</span>
        <span className="mt-0.5 block text-[12.5px] font-medium leading-snug text-white">{text}</span>
      </div>
      {!last && (
        <span className="hero-reveal grid h-7 w-7 place-items-center justify-self-center rounded-full bg-pulse-500 text-ink-950" style={{ animationDelay: `${delay + 450}ms` }} aria-hidden>
          <ArrowRight size={14} strokeWidth={2.6} className="rotate-90 sm:rotate-0" />
        </span>
      )}
    </>
  );
}
