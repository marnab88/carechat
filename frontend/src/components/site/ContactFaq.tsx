"use client";

import { Mail, MessageCircle, Phone, Send } from "lucide-react";
import { useState } from "react";
import { openPia } from "@/components/site/Pia";
import { SITE, waLink } from "@/lib/site";

const FAQ = [
  { q: "Do patients need to download an app?", a: "No. Everything happens in WhatsApp, which your patients already use every day." },
  { q: "Can the assistant give wrong medical advice?", a: "It doesn't give medical advice at all. Anything about symptoms, medicines or reports is handed to your staff with the full chat, and emergency words trigger the 108 ambulance number immediately." },
  { q: "What about WhatsApp's own charges?", a: "Meta charges per message for reminders and alerts — about 12 paise for a reminder in India. We pass these on at cost and show you the estimate before any broadcast." },
  { q: "Is patient data safe?", a: "Data is stored in India, encrypted, and visible only to your clinic's team. Patients give consent before anything is saved and can opt out by replying STOP." },
  { q: "We already use clinic software. Do we have to switch?", a: "No. CareChat can run on its own or connect to your existing system through our API, so bookings and reports flow both ways." },
  { q: "How long does setup take?", a: "Most clinics are live within a day. We set it up with you on a call — no technical knowledge needed." },
];

const field = "h-11 w-full rounded-xl bg-white/[0.07] px-3.5 text-[14.5px] text-white outline-none ring-1 ring-white/15 placeholder:text-ink-300 focus:ring-2 focus:ring-pulse-500";

export function ContactFaq() {
  const [f, setF] = useState({ name: "", clinic: "", phone: "" });
  const [tried, setTried] = useState(false);
  const ok = f.name.trim() && f.clinic.trim();

  function send(e: React.FormEvent) {
    e.preventDefault();
    setTried(true);
    if (!ok) return;
    const msg = `Hi CareChat team, I'm ${f.name.trim()} from ${f.clinic.trim()}.${f.phone.trim() ? ` My number is ${f.phone.trim()}.` : ""} I'd like a demo for my clinic.`;
    window.open(waLink(msg), "_blank", "noopener");
  }

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-12">
      {/* Contact */}
      <div id="contact" className="relative scroll-mt-24 overflow-hidden rounded-[32px] bg-ink-900 p-7 text-white shadow-[0_40px_90px_-45px_rgba(12,42,49,0.9)] sm:p-9">
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(31,181,143,0.35),transparent_65%)]" />
        <div className="relative">
          <h2 className="font-display text-[32px] font-bold leading-[1.05] tracking-[-0.02em] sm:text-[38px]">Talk to us</h2>
          <p className="mt-3 text-[15.5px] leading-relaxed text-ink-100/80">Tell us about your clinic and we&apos;ll show you CareChat with your own doctors and timings.</p>

          <div className="mt-6 grid gap-2.5">
            <a href={waLink("Hi CareChat team, I'd like to know more for my clinic.")} target="_blank" rel="noopener"
              className="flex items-center gap-3 rounded-2xl bg-[#25d366] px-4 py-3 font-semibold text-ink-950 transition hover:brightness-105">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-white/25"><MessageCircle size={18} aria-hidden /></span>
              <span className="flex-1"><span className="block text-[15px]">Chat on WhatsApp</span><span className="block text-[12.5px] font-medium opacity-80 tabular">{SITE.phones[0]}</span></span>
            </a>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {SITE.phones.map((ph) => (
                <a key={ph} href={`tel:${ph.replace(/\s/g, "")}`} className="flex items-center gap-3 rounded-2xl bg-white/[0.07] px-4 py-3 ring-1 ring-white/10 transition hover:bg-white/[0.12]">
                  <Phone size={17} className="text-pulse-500" aria-hidden /><span className="text-[14.5px] font-medium tabular">{ph}</span>
                </a>
              ))}
            </div>
            <a href={`mailto:${SITE.email}`} className="flex items-center gap-3 rounded-2xl bg-white/[0.07] px-4 py-3 ring-1 ring-white/10 transition hover:bg-white/[0.12]">
              <Mail size={17} className="text-pulse-500" aria-hidden /><span className="text-[14.5px] font-medium">{SITE.email}</span>
            </a>
          </div>

          <div className="my-7 flex items-center gap-3 text-[12.5px] text-ink-300"><span className="h-px flex-1 bg-white/10" />or send us your details<span className="h-px flex-1 bg-white/10" /></div>

          <form onSubmit={send} noValidate className="grid gap-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1.5 text-[13px] font-medium text-ink-100">Your name
                <input className={field} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Dr. Priya Sahoo" autoComplete="name" aria-invalid={tried && !f.name.trim()} />
              </label>
              <label className="grid gap-1.5 text-[13px] font-medium text-ink-100">Clinic or hospital
                <input className={field} value={f.clinic} onChange={(e) => setF({ ...f, clinic: e.target.value })} placeholder="Sunrise Clinic, Bhubaneswar" autoComplete="organization" aria-invalid={tried && !f.clinic.trim()} />
              </label>
            </div>
            <label className="grid gap-1.5 text-[13px] font-medium text-ink-100">Mobile number <span className="sr-only">(optional)</span>
              <input className={field} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="Optional" inputMode="tel" autoComplete="tel" />
            </label>
            {tried && !ok && <p className="text-[13px] font-medium text-amber-led" role="alert">Add your name and clinic so we know who to call back.</p>}
            <button type="submit" className="mt-1 flex h-12 items-center justify-center gap-2 rounded-xl bg-pulse-500 text-[15px] font-semibold text-ink-950 transition hover:bg-pulse-100">
              <Send size={16} aria-hidden />Send on WhatsApp
            </button>
            <p className="text-center text-[12.5px] text-ink-300">Opens WhatsApp with your message ready to send. Or <button type="button" onClick={openPia} className="font-semibold text-white underline underline-offset-4 decoration-white/30 hover:decoration-white">ask Pia</button> right now.</p>
          </form>
        </div>
      </div>

      {/* FAQ */}
      <div id="faq" className="scroll-mt-24">
        <h2 className="font-display text-[36px] font-bold leading-[1.05] tracking-[-0.025em] sm:text-[44px]">Questions clinics ask</h2>
        <div className="mt-8 grid gap-3">
          {FAQ.map((x, n) => (
            <details key={x.q} className="group rounded-2xl bg-white ring-1 ring-ink-100 transition open:shadow-[0_20px_44px_-28px_rgba(12,42,49,0.5)] open:ring-pulse-500/50" open={n === 0}>
              <summary className="flex cursor-pointer list-none items-center gap-4 px-5 py-4 text-[16.5px] font-semibold [&::-webkit-details-marker]:hidden">
                <span className="flex-1">{x.q}</span>
                <span aria-hidden className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-ink-100/70 text-[18px] transition duration-300 group-open:rotate-45 group-open:bg-ink-900 group-open:text-white">+</span>
              </summary>
              <p className="px-5 pb-5 text-[15px] leading-relaxed text-ink-700">{x.a}</p>
            </details>
          ))}
        </div>
      </div>
    </div>
  );
}
