"use client";

import {
  AlertTriangle, BellRing, CheckCheck, FileText, Megaphone, PhoneCall, PhoneMissed, PhoneOff, UserRound, Users, X,
} from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

/* One clinic day, two ways. Each moment plays a small "without" scene and the WhatsApp chat that replaces it. Sample data. */

const STEP_MS = 4500;
const PACE = 0.5; // scene animations are compressed to fit the shorter step

type Moment = {
  time: string;
  label: string;
  without: { title: string; scene: ReactNode; result: string };
  with: { title: string; chat: ReactNode; result: string };
};

const d = (ms: number): CSSProperties => ({ animationDelay: `${Math.round(ms * PACE)}ms` });

function In({ at, children, className = "" }: { at: number; children: ReactNode; className?: string }) {
  return <div className={`hero-reveal ${className}`} style={d(at)}>{children}</div>;
}

function P({ at, children }: { at: number; children: ReactNode }) {
  return (
    <In at={at} className="flex justify-start">
      <div className="max-w-[85%] rounded-2xl rounded-tl-md bg-white px-3 py-2 text-[13px] leading-snug text-ink-900 shadow-[0_1px_0_rgba(12,42,49,0.08)]">{children}</div>
    </In>
  );
}

function B({ at, children, time }: { at: number; children: ReactNode; time?: string }) {
  return (
    <In at={at} className="flex justify-end">
      <div className="max-w-[88%] rounded-2xl rounded-tr-md bg-[#dff3ea] px-3 py-2 text-[13px] leading-snug text-ink-900">
        <span className="mb-0.5 flex items-center gap-1 text-[10px] font-semibold text-pulse-700">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/carechat-mark.png" alt="" className="h-3 w-3" />CareChat
        </span>
        {children}
        {time && <span className="mt-0.5 flex items-center justify-end gap-1 text-[9.5px] text-ink-500">{time}<CheckCheck size={11} className="text-[#3b9be0]" aria-hidden /></span>}
      </div>
    </In>
  );
}

function Btn({ children, on }: { children: ReactNode; on?: boolean }) {
  return <span className={`flex h-7 items-center justify-center rounded-lg px-2 text-[11.5px] font-semibold ${on ? "bg-pulse-600 text-white" : "bg-white text-pulse-700 ring-1 ring-pulse-500/30"}`}>{children}</span>;
}

function CallRow({ at, name, state, tone }: { at: number; name: string; state: string; tone: "miss" | "ok" | "busy" }) {
  const c = tone === "miss" ? "text-coral-600" : tone === "ok" ? "text-pulse-700" : "text-[#8a5200]";
  const I = tone === "miss" ? PhoneMissed : tone === "ok" ? PhoneCall : PhoneOff;
  return (
    <In at={at} className="flex items-center gap-3 rounded-xl bg-white px-3 py-2 ring-1 ring-ink-100">
      <span className={`grid h-7 w-7 place-items-center rounded-full bg-paper ${c}`}><I size={14} aria-hidden /></span>
      <span className="flex-1 text-[13px] font-medium text-ink-900">{name}</span>
      <span className={`text-[12px] font-semibold ${c}`}>{state}</span>
    </In>
  );
}

const MOMENTS: Moment[] = [
  {
    time: "8:10 PM", label: "After closing",
    without: {
      title: "Clinic phone, after hours",
      scene: (
        <div className="grid gap-2">
          <CallRow at={100} name="+91 98••• 4821" state="Missed" tone="miss" />
          <CallRow at={700} name="+91 98••• 4821" state="Missed" tone="miss" />
          <CallRow at={1300} name="+91 98••• 4821" state="Missed" tone="miss" />
          <In at={2100} className="mt-1 rounded-xl bg-coral-100/70 px-3 py-2 text-[12.5px] text-coral-600">The patient books at the clinic down the road.</In>
        </div>
      ),
      result: "1 patient lost",
    },
    with: {
      title: "WhatsApp, 8:10 PM",
      chat: (
        <>
          <P at={100}>Kal Dr. Ananya ka appointment milega?</P>
          <B at={900}>Haan ji 🙏 Tomorrow&apos;s times:<span className="mt-1.5 grid grid-cols-3 gap-1"><Btn>10:30</Btn><Btn on>11:00</Btn><Btn>5:30</Btn></span></B>
          <P at={2000}>11:00</P>
          <B at={2800} time="8:11 PM"><b>✅ Booked · Token 7</b><br />Tomorrow 11:00 AM with Dr. Ananya Mishra.</B>
        </>
      ),
      result: "Booked in 52 seconds",
    },
  },
  {
    time: "9:00 AM", label: "Confirmations",
    without: {
      title: "Reception confirming today's list",
      scene: (
        <div className="grid gap-2">
          <CallRow at={100} name="Sunita Behera" state="No answer" tone="miss" />
          <CallRow at={600} name="Manoj Swain" state="Busy" tone="busy" />
          <CallRow at={1100} name="Kavya Reddy" state="Confirmed" tone="ok" />
          <CallRow at={1600} name="Harish Panda" state="No answer" tone="miss" />
          <In at={2200} className="mt-1 flex items-center justify-between rounded-xl bg-white px-3 py-2 text-[12.5px] ring-1 ring-ink-100"><span className="text-ink-500">Calls made</span><span className="font-semibold tabular text-ink-900">4 of 20 · 40 min</span></In>
        </div>
      ),
      result: "16 still unconfirmed",
    },
    with: {
      title: "Reminder sent by itself",
      chat: (
        <>
          <B at={100}><span className="flex items-center gap-1 font-semibold"><BellRing size={12} aria-hidden /> Reminder</span>Your visit with Dr. Rohan Patnaik is today at 10:30 AM.<span className="mt-1.5 grid grid-cols-2 gap-1"><Btn on>Confirm</Btn><Btn>Reschedule</Btn></span></B>
          <P at={1400}>Confirm ✅</P>
          <In at={2300} className="mx-auto rounded-full bg-white px-3 py-1 text-[11.5px] font-semibold text-pulse-700 ring-1 ring-pulse-500/30">18 of 20 replied by 9:15 AM</In>
        </>
      ),
      result: "No calls made",
    },
  },
  {
    time: "11:30 AM", label: "Waiting room",
    without: {
      title: "Waiting room",
      scene: (
        <div>
          <div className="grid grid-cols-8 gap-1.5" aria-hidden>
            {Array.from({ length: 32 }).map((_, i) => (
              <In key={i} at={i * 45} className={`grid h-9 place-items-center rounded-md ${i % 5 === 2 ? "bg-coral-100 text-coral-600" : "bg-white text-ink-300 ring-1 ring-ink-100"}`}>
                <UserRound size={13} />
              </In>
            ))}
          </div>
          <In at={1700} className="mt-3 rounded-xl bg-coral-100/70 px-3 py-2 text-[12.5px] text-coral-600">“How long will it be?” asked at the desk 14 times.</In>
        </div>
      ),
      result: "32 people in the room",
    },
    with: {
      title: "Patients wait at home",
      chat: (
        <>
          <B at={100}>Dr. Ananya is now seeing <b>token 4</b>. You&apos;re token 7 — 3 ahead, about 24 min.
            <span className="mt-2 flex gap-1" aria-hidden>
              {[4, 5, 6, 7].map((n) => <span key={n} className={`grid h-6 flex-1 place-items-center rounded-md text-[11px] font-bold tabular ${n === 4 ? "bg-ink-900 text-amber-led" : n === 7 ? "bg-pulse-500 text-white" : "bg-white text-ink-500"}`}>{n}</span>)}
            </span>
          </B>
          <B at={1600}>🚶 Please leave home now — you&apos;re next after 2 patients.</B>
          <P at={2600}>On my way 👍</P>
        </>
      ),
      result: "9 people in the room",
    },
  },
  {
    time: "12:15 PM", label: "Doctor delayed",
    without: {
      title: "Front desk",
      scene: (
        <div className="grid gap-2">
          <In at={100} className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-[12.5px] ring-1 ring-ink-100"><AlertTriangle size={14} className="text-[#8a5200]" aria-hidden />Dr. Mishra held up in surgery</In>
          {["“We've been waiting an hour!”", "“Nobody told us anything.”", "“I've left work for this.”"].map((t, i) => (
            <In key={t} at={700 + i * 550} className={`max-w-[85%] rounded-2xl bg-coral-100/70 px-3 py-2 text-[12.5px] text-coral-600 ${i % 2 ? "justify-self-end" : ""}`}>{t}</In>
          ))}
        </div>
      ),
      result: "18 patients not informed",
    },
    with: {
      title: "One tap from reception",
      chat: (
        <>
          <B at={100}><span className="flex items-center gap-1 font-semibold"><Megaphone size={12} aria-hidden /> Update from Sunrise Clinic</span>Dr. Mishra is running 30 min late. New time ~12:45 PM.<span className="mt-1.5 grid grid-cols-2 gap-1"><Btn on>Keep my slot</Btn><Btn>Reschedule</Btn></span></B>
          <In at={1500} className="mx-auto flex items-center gap-2 rounded-full bg-white px-3 py-1 text-[11.5px] font-semibold text-pulse-700 ring-1 ring-pulse-500/30">
            <Users size={13} aria-hidden /> Sent to 18 waiting patients <CheckCheck size={13} className="text-[#3b9be0]" aria-hidden />
          </In>
          <P at={2400}>Ok, thanks for telling 🙏</P>
        </>
      ),
      result: "Everyone told in 1 tap",
    },
  },
  {
    time: "5:00 PM", label: "Reports",
    without: {
      title: "Clinic phone, evening",
      scene: (
        <div className="grid gap-2">
          {["Manoj Swain", "Neha Gupta", "Arjun Singh", "Bhavna Tripathy"].map((n, i) => (
            <In key={n} at={100 + i * 500} className="flex items-center gap-3 rounded-xl bg-white px-3 py-2 ring-1 ring-ink-100">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-paper text-[#8a5200]"><PhoneCall size={14} aria-hidden /></span>
              <span className="flex-1 text-[13px] font-medium">{n}</span>
              <span className="text-[12px] text-ink-500">“Please resend my report”</span>
            </In>
          ))}
        </div>
      ),
      result: "An evening on the phone",
    },
    with: {
      title: "Report sent when ready",
      chat: (
        <>
          <B at={100} time="4:58 PM">Your blood test report is ready.
            <span className="mt-1.5 flex items-center gap-2 rounded-lg bg-white px-2.5 py-2">
              <FileText size={18} className="text-coral-600" aria-hidden />
              <span><span className="block text-[12px] font-semibold">CBC_Report.pdf</span><span className="block text-[10px] text-ink-500">2 pages</span></span>
            </span>
          </B>
          <P at={1500}>Got it, thank you doctor 🙏</P>
        </>
      ),
      result: "Zero report calls",
    },
  },
];

export function DayAtDesk() {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [cycle, setCycle] = useState(0); // replays the panels
  const [bar, setBar] = useState(0); // restarts the progress bar and its timer
  const reduced = useRef(false);

  useEffect(() => { reduced.current = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false; }, []);

  useEffect(() => {
    if (paused || reduced.current) return;
    const t = setTimeout(() => { setI((x) => (x + 1) % MOMENTS.length); setCycle((c) => c + 1); setBar((b) => b + 1); }, STEP_MS);
    return () => clearTimeout(t);
  }, [i, paused, bar]);

  const m = MOMENTS[i];
  const go = (n: number) => { setI(n); setCycle((c) => c + 1); setBar((b) => b + 1); };
  const resume = () => { setPaused(false); setBar((b) => b + 1); };

  return (
    <div onMouseEnter={() => setPaused(true)} onMouseLeave={resume} onFocus={() => setPaused(true)} onBlur={resume}>
      {/* Timeline */}
      <div className="overflow-x-auto pb-1">
        <ol className="flex min-w-[640px] gap-2" role="tablist" aria-label="Moments in a clinic day">
          {MOMENTS.map((x, n) => (
            <li key={x.time} className="flex-1">
              <button type="button" role="tab" aria-selected={n === i} onClick={() => go(n)}
                className={`group w-full rounded-2xl px-4 py-3 text-left transition ${n === i ? "bg-ink-900 text-white shadow-[0_14px_30px_-16px_rgba(12,42,49,0.8)]" : "bg-white text-ink-900 ring-1 ring-ink-100 hover:ring-ink-300"}`}>
                <span className={`block font-display text-[18px] font-bold tabular ${n === i ? "text-amber-led" : ""}`}>{x.time}</span>
                <span className={`block text-[12.5px] ${n === i ? "text-ink-100" : "text-ink-500"}`}>{x.label}</span>
                <span className={`mt-2.5 block h-1 overflow-hidden rounded-full ${n === i ? "bg-white/15" : n < i ? "bg-pulse-500" : "bg-ink-100"}`}>
                  {n === i && <span key={bar} className="progress-fill block h-full rounded-full bg-amber-led" style={{ animationDuration: `${STEP_MS}ms`, animationPlayState: paused ? "paused" : "running" }} />}
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>

      {/* Panels */}
      <div key={`${i}-${cycle}`} className="mt-5 grid gap-4 lg:grid-cols-2" role="tabpanel" aria-live="polite">
        <section className="flex flex-col overflow-hidden rounded-3xl bg-[#eef0ef] ring-1 ring-ink-100">
          <header className="flex items-center justify-between gap-3 px-5 pt-5">
            <span className="flex items-center gap-2.5 whitespace-nowrap font-display text-[22px] font-bold text-coral-600 sm:text-[26px]"><span className="grid h-9 w-9 place-items-center rounded-full bg-coral-100 text-coral-600"><X size={18} strokeWidth={3} aria-hidden /></span>Without CareChat</span>
            <span className="hidden text-right text-[12px] text-ink-500 sm:block">{m.without.title}</span>
          </header>
          <div className="min-h-[300px] flex-1 px-5 py-4">{m.without.scene}</div>
          <In at={2800} className="m-3 mt-0 flex items-center justify-between rounded-2xl bg-white px-4 py-3 ring-1 ring-ink-100">
            <span className="text-[12px] text-ink-500">Result</span>
            <span className="font-display text-[17px] font-bold text-coral-600">{m.without.result}</span>
          </In>
        </section>

        <section className="flex flex-col overflow-hidden rounded-3xl bg-[linear-gradient(160deg,#0f4c49_0%,#0c2a31_100%)] text-white ring-1 ring-ink-900">
          <header className="flex items-center justify-between gap-3 px-5 pt-5">
            <span className="flex items-center gap-2.5 whitespace-nowrap font-display text-[22px] font-bold text-pulse-500 sm:text-[26px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/carechat-mark.png" alt="" className="h-9 w-9 rounded-full bg-white p-1" />With CareChat
            </span>
            <span className="hidden text-right text-[12px] text-ink-300 sm:block">{m.with.title}</span>
          </header>
          <div className="chat-wall mx-4 mt-4 flex min-h-[284px] flex-1 flex-col justify-end gap-2 rounded-2xl p-3">{m.with.chat}</div>
          <In at={3200} className="m-3 flex items-center justify-between rounded-2xl bg-white/10 px-4 py-3 ring-1 ring-white/10">
            <span className="text-[12px] text-ink-300">Result</span>
            <span className="font-display text-[17px] font-bold text-pulse-500">{m.with.result}</span>
          </In>
        </section>
      </div>
      <p className="mt-3 text-right text-[11.5px] text-ink-500">Simulation · sample data</p>
    </div>
  );
}
