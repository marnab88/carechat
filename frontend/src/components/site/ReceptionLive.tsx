"use client";

import { BellRing, CheckCheck, Inbox, MessageCircle, Plus, Ticket, UserPlus } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

/* The reception screen, running: every few seconds reception calls the next token and patients hear about it on WhatsApp. Sample data. */

const NAMES = ["Aarav Nayak · 6", "Ishita Pradhan · 4", "Riya Das · 9", "Kabir Sahu · 2", "Anika Mohanty · 7", "Vihaan Rath · 5", "Diya Patra · 3", "Reyansh Jena · 8"];
const FIRST = (s: string) => s.split(" ")[0];
const STEP_MS = 3600;

const POINTS = [
  { icon: BellRing, anim: "icon-ring", title: "Call next, everyone knows", text: "One tap moves the queue and every waiting patient's WhatsApp updates." },
  { icon: UserPlus, anim: "icon-pop", title: "Walk-ins in seconds", text: "Type a name and number, hand over a token. They get the same live updates." },
  { icon: Inbox, anim: "icon-bob", title: "One shared inbox", text: "Chats that need a person land on top, with the whole conversation." },
];

export function ReceptionLive() {
  const [serving, setServing] = useState(10);
  const [pressing, setPressing] = useState(false);
  const reduced = useRef(false);

  useEffect(() => {
    reduced.current = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    if (reduced.current) return;
    let press: ReturnType<typeof setTimeout>;
    const t = setInterval(() => {
      setPressing(true);
      press = setTimeout(() => { setPressing(false); setServing((s) => (s >= 17 ? 10 : s + 1)); }, 420);
    }, STEP_MS);
    return () => { clearInterval(t); clearTimeout(press); };
  }, []);

  const name = (tok: number) => NAMES[(tok - 10) % NAMES.length];
  const queue = [1, 2, 3, 4].map((k) => serving + k);
  const status = (k: number) => (k <= 2 ? { t: "Arrived", c: "bg-pulse-100 text-pulse-700" } : k === 3 ? { t: "On the way", c: "bg-amber-led/25 text-[#8a5200]" } : { t: "Booked on WhatsApp", c: "bg-[#e3eefb] text-[#2f6fa8]" });

  return (
    <div className="grid items-center gap-14 lg:grid-cols-[0.82fr_1.18fr]">
      {/* Copy */}
      <div>
        <h2 className="font-display text-[36px] font-bold leading-[1.05] tracking-[-0.025em] sm:text-[48px]">Your reception sees it all, live.</h2>
        <p className="mt-5 text-[17px] leading-relaxed text-ink-100/80">One screen per doctor: who has arrived, who&apos;s inside and who is next.</p>
        <ul className="mt-8 grid gap-4">
          {POINTS.map(({ icon: I, anim, title, text }) => (
            <li key={title} className="flex gap-4 rounded-2xl bg-white/[0.04] p-4 ring-1 ring-white/10">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-amber-led/15 text-amber-led"><I size={21} className={anim} aria-hidden /></span>
              <span>
                <span className="block font-display text-[17px] font-bold text-white">{title}</span>
                <span className="mt-0.5 block text-[14.5px] leading-relaxed text-ink-100/75">{text}</span>
              </span>
            </li>
          ))}
        </ul>
        <Link href="/login/?demo=1" className="mt-8 inline-flex h-12 items-center rounded-xl bg-amber-led px-6 text-[15px] font-semibold text-ink-950 shadow-[0_14px_30px_-12px_rgba(255,181,71,0.8)] hover:brightness-105">Open the reception screen</Link>
      </div>

      {/* Live screen */}
      <div className="relative pb-10 lg:pb-0">
        <div aria-hidden className="pointer-events-none absolute -inset-8 rounded-[48px] bg-[radial-gradient(closest-side,rgba(255,181,71,0.16),transparent)]" />

        <div className="relative overflow-hidden rounded-2xl bg-white shadow-[0_50px_100px_-40px_rgba(0,0,0,0.9)] ring-1 ring-white/10" aria-label="Sample reception screen">
          {/* Window bar */}
          <div className="flex items-center gap-3 border-b border-ink-100 bg-paper px-4 py-2.5">
            <span className="flex gap-1.5" aria-hidden><span className="h-2.5 w-2.5 rounded-full bg-coral-600/70" /><span className="h-2.5 w-2.5 rounded-full bg-amber-led" /><span className="h-2.5 w-2.5 rounded-full bg-pulse-500" /></span>
            <span className="flex-1 truncate rounded-md bg-white px-3 py-1 text-center text-[11.5px] text-ink-500 ring-1 ring-ink-100">carechat · Live queue · OPD 2</span>
            <span className="flex items-center gap-1.5 text-[11px] font-semibold text-pulse-700"><span className="live-dot h-1.5 w-1.5 rounded-full bg-pulse-500" />Live</span>
          </div>

          {/* LED board */}
          <div className="led-panel flex items-center gap-5 px-6 py-5 text-white">
            <div className="flex-1">
              <p className="text-[17px] font-semibold">Dr. Rohan Patnaik</p>
              <p className="text-[13px] text-ink-300">Paediatrician · {serving - 1} of 24 seen</p>
              <div className="mt-3 flex gap-5 text-[12px]">
                <span><span className="text-white/55">Next </span><span className="led-text tabular">{serving + 1} · {serving + 2}</span></span>
                <span><span className="text-white/55">Avg wait </span><span className="led-text">~8 min</span></span>
              </div>
            </div>
            <div className="text-right">
              <p className="led-text text-[12px]">Now serving</p>
              <p key={serving} className="led-digits led-digits-sm animate-flip-in font-display text-[78px] font-extrabold leading-[0.85] tabular">{serving}</p>
            </div>
          </div>

          {/* Queue */}
          <ul className="divide-y divide-ink-100 text-ink-900">
            <li className="flex items-center gap-4 bg-amber-led/10 px-6 py-3">
              <span key={`in-${serving}`} className="animate-bubble grid h-9 w-9 place-items-center rounded-lg bg-ink-900 font-display font-bold text-amber-led tabular">{serving}</span>
              <span className="flex-1 text-[14px] font-semibold">{name(serving)}</span>
              <span className="rounded-full bg-ink-900 px-2.5 py-1 text-[11.5px] font-semibold text-white">With doctor</span>
            </li>
            {queue.map((tok, n) => {
              const st = status(n + 1);
              return (
                <li key={tok} className="animate-bubble flex items-center gap-4 px-6 py-3" style={{ animationDelay: `${n * 60}ms` }}>
                  <span className={`grid h-9 w-9 place-items-center rounded-lg font-display font-bold tabular ${n < 2 ? "bg-pulse-100 text-pulse-700" : "bg-ink-100/60 text-ink-700"}`}>{tok}</span>
                  <span className="flex-1 text-[14px] font-medium">{name(tok)}</span>
                  <span className={`hidden rounded-full px-2.5 py-1 text-[11.5px] font-semibold sm:inline ${st.c}`}>{st.t}</span>
                  <span className="w-14 text-right text-[13px] tabular text-ink-500">~{(n + 1) * 8} min</span>
                </li>
              );
            })}
          </ul>

          {/* Actions */}
          <div className="flex items-center justify-between gap-3 border-t border-ink-100 bg-paper px-6 py-3.5">
            <span className="flex items-center gap-2 text-[13px] text-ink-500"><Ticket size={15} aria-hidden />4 waiting · 2 arrived</span>
            <span className="flex gap-2">
              <span className="hidden items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-[13px] font-semibold text-ink-700 ring-1 ring-ink-100 sm:flex"><Plus size={14} aria-hidden />Walk-in</span>
              <span className={`relative rounded-lg bg-ink-900 px-4 py-2 text-[13px] font-semibold text-white transition-transform duration-200 ${pressing ? "scale-90 bg-pulse-600" : ""}`}>
                <span className="absolute inset-0 animate-ping rounded-lg bg-amber-led/40 [animation-duration:1.8s]" aria-hidden />
                <span className="relative">Call next</span>
              </span>
            </span>
          </div>
        </div>

        {/* WhatsApp alert to the next patient */}
        <div key={`wa-${serving}`} className="hero-reveal absolute -bottom-2 left-4 z-10 w-[270px] rounded-2xl bg-white p-3 text-ink-900 shadow-[0_24px_50px_-20px_rgba(0,0,0,0.7)] ring-1 ring-ink-100 sm:-left-8 lg:-bottom-8" style={{ animationDelay: "250ms" }}>
          <p className="flex items-center gap-1.5 text-[11px] font-semibold text-[#128c7e]"><MessageCircle size={13} aria-hidden />WhatsApp · Sunrise Clinic</p>
          <p className="mt-1 text-[13px] leading-snug"><b>{FIRST(name(serving + 1))}</b>, token <b className="tabular">{serving + 1}</b> — you&apos;re next. Please come to OPD 2.</p>
          <p className="mt-1 flex items-center justify-end gap-1 text-[10px] text-ink-500">just now<CheckCheck size={12} className="text-[#3b9be0]" aria-hidden /></p>
        </div>
        <div key={`sent-${serving}`} className="hero-reveal absolute -top-4 right-4 z-10 flex items-center gap-2 rounded-full bg-pulse-500 px-3.5 py-2 text-[12.5px] font-semibold text-ink-950 shadow-[0_14px_30px_-12px_rgba(31,181,143,0.9)] sm:-right-5" style={{ animationDelay: "500ms" }}>
          <CheckCheck size={14} aria-hidden />Queue update sent to 4 patients
        </div>
      </div>
    </div>
  );
}
