"use client";

import clsx from "clsx";
import { MessageCircle, Send, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { answer, WELCOME, type PiaAnswer } from "@/lib/pia";
import { waLink } from "@/lib/site";

type Msg = { from: "pia" | "you"; text: string; chips?: string[]; action?: PiaAnswer["action"] | "lead-done" };
type Lead = { name: string; clinic: string; phone: string; city: string };

const LEAD_STEPS: { key: keyof Lead; ask: string; check?: (v: string) => string | null }[] = [
  { key: "name", ask: "What's your name?" },
  { key: "clinic", ask: "Which clinic or hospital are you from?" },
  {
    key: "phone", ask: "Your mobile number (WhatsApp preferred)?",
    check: (v) => (v.replace(/\D/g, "").length >= 10 ? null : "That doesn't look like a 10-digit mobile number. Please type it again."),
  },
  { key: "city", ask: "Which city?" },
];

const STORE = "carechat_pia";
const PIA_API = process.env.NEXT_PUBLIC_PIA_API; // e.g. https://api.picassistclinic.in/api

export function PiaAvatar({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden>
      <circle cx="20" cy="20" r="20" fill="#1fb58f" />
      <path d="M9 19c0-6.6 4.9-11 11-11s11 4.4 11 11" fill="#0c2a31" />
      <circle cx="20" cy="21.5" r="8.5" fill="#f7d9bf" />
      <circle cx="16.8" cy="21" r="1.2" fill="#0c2a31" />
      <circle cx="23.2" cy="21" r="1.2" fill="#0c2a31" />
      <path d="M17.2 24.6c1.6 1.3 4 1.3 5.6 0" stroke="#0c2a31" strokeWidth="1.3" fill="none" strokeLinecap="round" />
      <path d="M11.5 20a8.5 8.5 0 0 1 17 0" stroke="#ffb547" strokeWidth="2" fill="none" strokeLinecap="round" />
      <rect x="27.3" y="19" width="2.6" height="5" rx="1.3" fill="#ffb547" />
    </svg>
  );
}

export function Pia() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [nudge, setNudge] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([{ from: "pia", ...WELCOME }]);
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const [lead, setLead] = useState<{ step: number; data: Partial<Lead> } | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  // Restore this visitor's chat for the session.
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(STORE);
      const parsed = saved ? JSON.parse(saved) : null;
      if (Array.isArray(parsed) && parsed.every((m) => m && typeof m.text === "string")) setMsgs(parsed);
    } catch { /* storage unavailable */ }
    const t = setTimeout(() => setNudge(true), 6000);
    const openEvt = () => setOpen(true);
    window.addEventListener("pia:open", openEvt);
    return () => { clearTimeout(t); window.removeEventListener("pia:open", openEvt); };
  }, []);

  useEffect(() => {
    try { sessionStorage.setItem(STORE, JSON.stringify(msgs.slice(-40))); } catch { /* ignore */ }
    end.current?.scrollIntoView({ block: "end" });
  }, [msgs, typing]);

  useEffect(() => {
    if (open) { setNudge(false); setTimeout(() => input.current?.focus(), 50); }
  }, [open]);

  function say(m: Msg, delay = 650) {
    setTyping(true);
    setTimeout(() => { setTyping(false); setMsgs((x) => [...x, m]); }, delay);
  }

  async function ask(raw: string) {
    const q = raw.trim();
    if (!q) return;
    setText("");
    setMsgs((x) => [...x, { from: "you", text: q }]);

    if (lead) return leadStep(q);

    let a: PiaAnswer = answer(q);
    if (PIA_API && !["See live demo", "Book a walkthrough"].includes(q)) {
      try {
        const res = await fetch(`${PIA_API}/pia/chat`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ message: q, history: msgs.slice(-8).map((m) => ({ role: m.from === "you" ? "user" : "assistant", content: m.text })) }),
        });
        if (res.ok) a = await res.json();
      } catch { /* fall back to the built-in answers */ }
    }

    if (a.action === "lead") {
      say({ from: "pia", text: a.text });
      setLead({ step: 0, data: {} });
      say({ from: "pia", text: LEAD_STEPS[0].ask }, 1300);
      return;
    }
    say({ from: "pia", ...a });
    if (a.action === "demo") setTimeout(() => router.push("/login/?demo=1"), 1600);
    if (a.action === "signup") setTimeout(() => router.push("/signup/"), 1800);
  }

  async function leadStep(v: string) {
    const step = LEAD_STEPS[lead!.step];
    const err = step.check?.(v);
    if (err) return say({ from: "pia", text: err }, 400);
    const data = { ...lead!.data, [step.key]: v } as Lead;
    const next = lead!.step + 1;
    if (next < LEAD_STEPS.length) {
      setLead({ step: next, data });
      return say({ from: "pia", text: LEAD_STEPS[next].ask }, 450);
    }
    setLead(null);
    const first = data.name.replace(/^(dr|mr|mrs|ms|shri|smt)\.?\s+/i, "").split(" ")[0] || data.name;
    let saved = false;
    if (PIA_API) {
      try {
        const res = await fetch(`${PIA_API}/leads`, {
          method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ ...data, source: "website-pia", page: window.location.pathname }),
        });
        saved = res.ok;
      } catch { /* not reachable */ }
    }
    say({
      from: "pia",
      text: saved
        ? `Thanks ${first}! Our team will call you on ${data.phone} within one working day. Meanwhile, have a look around the live demo.`
        : `Thanks ${first}! Tap below to send these details to our team on WhatsApp — they'll fix a time with you.`,
      action: saved ? undefined : "lead-done",
      chips: ["See live demo"],
    });
    try { sessionStorage.setItem("carechat_lead", JSON.stringify(data)); } catch { /* ignore */ }
  }

  const lastLead = (() => { try { return JSON.parse(sessionStorage.getItem("carechat_lead") ?? "null") as Lead | null; } catch { return null; } })();

  return (
    <>
      {/* Launcher */}
      <div className="fixed bottom-5 right-5 z-50 flex items-end gap-3">
        {nudge && !open && (
          <button onClick={() => setOpen(true)} className="animate-bubble hidden max-w-[220px] rounded-2xl rounded-br-sm bg-white px-4 py-3 text-left text-[14px] text-ink-900 shadow-xl ring-1 ring-ink-100 sm:block">
            Running a clinic? Ask me how patients can book on WhatsApp.
          </button>
        )}
        <button onClick={() => setOpen((o) => !o)} aria-label={open ? "Close chat with Pia" : "Chat with Pia"}
          className="grid h-16 w-16 place-items-center rounded-full bg-ink-900 shadow-[0_14px_40px_-10px_rgba(7,28,33,0.7)] ring-4 ring-white transition hover:scale-105">
          {open ? <X className="text-white" /> : <PiaAvatar size={52} />}
        </button>
      </div>

      {open && (
        <section role="dialog" aria-label="Chat with Pia" className="animate-bubble fixed inset-x-3 bottom-24 z-50 flex max-h-[min(640px,calc(100dvh-120px))] flex-col overflow-hidden rounded-3xl bg-white shadow-[0_30px_80px_-20px_rgba(7,28,33,0.55)] ring-1 ring-ink-100 sm:inset-x-auto sm:right-5 sm:w-[380px]">
          <header className="flex items-center gap-3 bg-ink-900 px-4 py-3.5 text-white">
            <PiaAvatar size={40} />
            <div className="min-w-0 flex-1 leading-tight">
              <p className="font-display text-[16px] font-bold">Pia</p>
              <p className="flex items-center gap-1.5 text-[12px] text-ink-300"><span className="live-dot h-1.5 w-1.5 rounded-full bg-pulse-500" />CareChat assistant · replies instantly</p>
            </div>
            <button onClick={() => setOpen(false)} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-lg text-ink-300 hover:bg-ink-800 hover:text-white"><X size={18} /></button>
          </header>

          <div className="chat-wall min-h-[300px] flex-1 overflow-auto px-3 py-4 scrollbar-thin" aria-live="polite">
            <div className="grid gap-2.5">
              {msgs.map((m, i) => (
                <div key={i} className={clsx("flex", m.from === "you" ? "justify-end" : "justify-start")}>
                  <div className={clsx("max-w-[88%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-[14px] leading-snug shadow-sm",
                    m.from === "you" ? "rounded-tr-sm bg-[#d9fdd3] text-ink-900" : "rounded-tl-sm bg-white text-ink-900")}>
                    {m.text}
                    {m.action === "human" && (
                      <a href={waLink("Hi CareChat team, I'd like to know more about CareChat for my clinic.")} target="_blank" rel="noopener"
                        className="mt-2.5 flex h-10 items-center justify-center gap-2 rounded-xl bg-pulse-600 text-[14px] font-semibold text-white hover:bg-pulse-700">
                        <MessageCircle size={16} />Chat on WhatsApp
                      </a>
                    )}
                    {m.action === "lead-done" && lastLead && (
                      <a href={waLink(`Hi CareChat team, I'd like a demo.\nName: ${lastLead.name}\nClinic: ${lastLead.clinic}\nPhone: ${lastLead.phone}\nCity: ${lastLead.city}`)}
                        target="_blank" rel="noopener"
                        className="mt-2.5 flex h-10 items-center justify-center gap-2 rounded-xl bg-pulse-600 text-[14px] font-semibold text-white hover:bg-pulse-700">
                        <MessageCircle size={16} />Send on WhatsApp
                      </a>
                    )}
                  </div>
                </div>
              ))}
              {typing && (
                <div className="w-14 rounded-2xl rounded-tl-sm bg-white px-3 py-3 shadow-sm">
                  <span className="flex gap-1">{[0, 1, 2].map((d) => <span key={d} className="typing-dot h-1.5 w-1.5 rounded-full bg-ink-500" />)}</span>
                </div>
              )}
              {!typing && !lead && msgs.at(-1)?.chips && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {msgs.at(-1)!.chips!.map((c) => (
                    <button key={c} onClick={() => ask(c)} className="rounded-full border border-pulse-500/50 bg-white px-3 py-1.5 text-[13px] font-medium text-pulse-700 transition hover:bg-pulse-100">{c}</button>
                  ))}
                </div>
              )}
              <div ref={end} />
            </div>
          </div>

          <form onSubmit={(e) => { e.preventDefault(); ask(text); }} className="flex items-center gap-2 border-t border-ink-100 p-2.5">
            <input ref={input} value={text} onChange={(e) => setText(e.target.value)}
              inputMode={lead && LEAD_STEPS[lead.step].key === "phone" ? "tel" : "text"}
              placeholder={lead ? LEAD_STEPS[lead.step].ask : "Ask about pricing, setup, languages…"}
              className="h-11 min-w-0 flex-1 rounded-xl bg-paper px-3.5 text-[16px] outline-none ring-1 ring-ink-100 focus:ring-2 focus:ring-pulse-500 sm:text-[14px]" />
            <button type="submit" aria-label="Send" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-pulse-600 text-white hover:bg-pulse-700"><Send size={17} /></button>
          </form>
          <p className="bg-white pb-2 text-center text-[11px] text-ink-500">Pia answers questions about CareChat. For medical help, contact your doctor.</p>
        </section>
      )}
    </>
  );
}

/** Any button on the page can open Pia: window.dispatchEvent(new Event("pia:open")) */
export const openPia = () => window.dispatchEvent(new Event("pia:open"));

