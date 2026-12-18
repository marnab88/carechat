"use client";

import { CheckCheck, Mic } from "lucide-react";
import { useEffect, useState } from "react";

type Line = { from: "patient" | "clinic"; text: string; voice?: boolean; pick?: string[] };

/** One booking, start to finish — the story the login page tells. */
const SCRIPT: Line[] = [
  { from: "patient", text: "Kal subah Dr. Ananya ka appointment milega?", voice: true },
  { from: "clinic", text: "Haan ji 🙂 Kal 10 baje se OPD hai. Kis ke liye book karun?", pick: ["Self", "Mother"] },
  { from: "patient", text: "Mother — Kamala Devi, 64" },
  { from: "clinic", text: "✅ Booked! Token 18 · Tomorrow, 10:00 AM. Main 2 patient pehle aapko message kar dungi." },
];

const STEP_MS = 2100;

export function LiveDesk() {
  const [step, setStep] = useState(0); // number of bubbles visible
  const [serving, setServing] = useState(14);
  const [typing, setTyping] = useState(false);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setStep(SCRIPT.length);
      return;
    }
    let i = 0;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      if (i < SCRIPT.length) {
        const next = SCRIPT[i];
        if (next.from === "clinic") {
          setTyping(true);
          timer = setTimeout(() => {
            setTyping(false);
            setStep(++i);
            timer = setTimeout(tick, STEP_MS);
          }, 900);
          return;
        }
        setStep(++i);
        timer = setTimeout(tick, STEP_MS);
      } else {
        // The queue moves on, the conversation resets.
        setServing((n) => (n >= 21 ? 14 : n + 1));
        i = 0;
        timer = setTimeout(() => {
          setStep(0);
          timer = setTimeout(tick, 700);
        }, 2600);
      }
    };
    timer = setTimeout(tick, 900);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="@container relative"><div className="grid items-center gap-6 @[600px]:grid-cols-[minmax(0,1fr)_280px]">
      {/* Token board */}
      <figure aria-label={`Waiting-room display: now serving token ${serving}`} className="led-panel rounded-[22px] p-5 sm:p-6 ring-1 ring-white/5 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.8)]">
        <div className="flex items-center justify-between text-[13px]">
          <span className="led-text font-display tracking-wide">OPD 2 · Dr. Ananya Mishra</span>
          <span className="flex items-center gap-2 text-ink-300">
            <span className="live-dot h-2 w-2 rounded-full bg-pulse-500" />
            Live
          </span>
        </div>
        <div className="mt-4 flex items-end gap-5">
          <div>
            <p className="led-text text-sm opacity-80">Now serving</p>
            <p key={serving} className="led-digits animate-flip-in font-display font-extrabold leading-[0.85] tabular text-[96px] @[720px]:text-[136px]">
              {serving}
            </p>
          </div>
          <dl className="mb-3 grid gap-2 whitespace-nowrap text-[13px]">
            <div className="flex gap-2"><dt className="text-ink-300 w-14">Next</dt><dd className="led-text tabular">{serving + 1}, {serving + 2}, {serving + 3}</dd></div>
            <div className="flex gap-2"><dt className="text-ink-300 w-14">Wait</dt><dd className="led-text tabular">~8 min</dd></div>
            <div className="flex gap-2"><dt className="text-ink-300 w-14">Seen</dt><dd className="led-text tabular">{serving - 1} today</dd></div>
          </dl>
        </div>
      </figure>

      {/* WhatsApp thread */}
      <div className="relative mx-auto hidden w-full max-w-[280px] rounded-[30px] sm:block bg-ink-950 p-2 ring-1 ring-white/10 shadow-[0_40px_90px_-30px_rgba(0,0,0,0.9)]">
        <div className="overflow-hidden rounded-[24px]">
          <div className="flex items-center gap-3 bg-pulse-700 px-4 py-3 text-white">
            <div className="grid h-9 w-9 place-items-center rounded-full bg-white/15 font-display text-sm font-bold">SC</div>
            <div className="leading-tight">
              <p className="text-[14px] font-semibold">Sunrise Clinic</p>
              <p className="text-[11px] text-white/75">{typing ? "typing…" : "Assistant · replies instantly"}</p>
            </div>
          </div>
          <div className="chat-wall flex h-[320px] flex-col justify-end gap-2 overflow-hidden px-3 py-3" aria-live="polite">
            {SCRIPT.slice(0, step).map((line, idx) => (
              <Bubble key={`${idx}-${serving}`} line={line} />
            ))}
            {typing && (
              <div className="animate-bubble w-14 rounded-2xl rounded-tl-sm bg-white px-3 py-2.5 shadow-sm">
                <span className="flex gap-1">
                  {[0, 1, 2].map((d) => <span key={d} className="typing-dot h-1.5 w-1.5 rounded-full bg-ink-500" />)}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
    </div>
  );
}

function Bubble({ line }: { line: Line }) {
  const mine = line.from === "patient";
  return (
    <div className={`animate-bubble flex ${mine ? "justify-end" : "justify-start"}`}>
      <div className={`max-w-[86%] rounded-2xl px-3 py-2 text-[13px] leading-snug shadow-sm ${mine ? "rounded-tr-sm bg-[#d9fdd3] text-ink-900" : "rounded-tl-sm bg-white text-ink-900"}`}>
        {line.voice && (
          <span className="mb-1 flex items-center gap-2 text-ink-500">
            <Mic size={13} aria-hidden />
            <span className="flex h-3 items-end gap-[2px]" aria-hidden>
              {[5, 9, 6, 11, 7, 10, 4, 8, 6, 9, 5].map((h, i) => <span key={i} className="w-[2px] rounded bg-pulse-600" style={{ height: h }} />)}
            </span>
            <span className="text-[11px]">0:04</span>
          </span>
        )}
        <span className={line.voice ? "text-[12px] italic text-ink-700" : ""}>{line.text}</span>
        {line.pick && (
          <span className="mt-2 grid gap-1">
            {line.pick.map((p) => (
              <span key={p} className="rounded-lg border border-ink-100 py-1 text-center text-[12px] font-medium text-pulse-700">{p}</span>
            ))}
          </span>
        )}
        <span className="mt-0.5 flex items-center justify-end gap-1 text-[10px] text-ink-500">
          9:4{line.from === "patient" ? "1" : "2"} {mine && <CheckCheck size={12} className="text-sky-500" aria-hidden />}
        </span>
      </div>
    </div>
  );
}
