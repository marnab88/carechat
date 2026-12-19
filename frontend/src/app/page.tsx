"use client";

import { ArrowRight, Check, Clock3, Lock, MapPin, QrCode, ShieldCheck, Smartphone, Stethoscope, X } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/Logo";
import { HeroSimulator } from "@/components/site/HeroSimulator";
import {
  BookingMock, DelayMock, PaymentMock, QueueMock, ReminderMock, ReportMock, SafetyMock, VoiceMock,
} from "@/components/site/Mockups";
import { openPia, Pia } from "@/components/site/Pia";
import { SITE, waLink } from "@/lib/site";

const GREETINGS: [string, string][] = [
  ["नमस्ते", "Hindi"], ["ନମସ୍କାର", "Odia"], ["নমস্কার", "Bengali"], ["வணக்கம்", "Tamil"], ["నమస్కారం", "Telugu"],
  ["नमस्कार", "Marathi"], ["ನಮಸ್ಕಾರ", "Kannada"], ["നമസ്കാരം", "Malayalam"], ["નમસ્તે", "Gujarati"], ["ਸਤ ਸ੍ਰੀ ਅਕਾਲ", "Punjabi"], ["Hello", "English"],
];

const DAY = [
  { time: "8:10 PM", before: "A patient calls after closing. Nobody picks up, so they book at the clinic down the road.", after: "They book on WhatsApp in under a minute and get token 7 for tomorrow." },
  { time: "9:00 AM", before: "Reception phones twenty patients to confirm. Half don't answer.", after: "Reminders went out at 9. Confirm and Reschedule replies are already in." },
  { time: "11:30 AM", before: "The waiting room is full and everyone asks the desk how long it will be.", after: "Patients wait at home and leave when they're 3 away from their turn." },
  { time: "12:15 PM", before: "The doctor is held up in surgery. The desk faces the anger.", after: "One tap tells all 18 waiting patients the new time." },
  { time: "5:00 PM", before: "“Please resend my report” calls all evening.", after: "Reports reach the patient's WhatsApp the moment they're ready." },
];

const TILES: { title: string; text: string; mock: ReactNode; span: string }[] = [
  { title: "Booking in a few taps", text: "Patients pick the doctor, the day and a time or token inside WhatsApp. Family members are booked from the same number, each with their own history.", mock: <BookingMock />, span: "lg:col-span-3" },
  { title: "Live OPD queue on their phone", text: "Every patient sees how many are ahead and roughly how long. They get a message to come in when 3 are left.", mock: <QueueMock />, span: "lg:col-span-3" },
  { title: "Voice notes, in their language", text: "Hindi, Odia, Bengali, Tamil, Telugu, Marathi and more. Elderly patients just speak.", mock: <VoiceMock />, span: "lg:col-span-2" },
  { title: "Fewer no-shows", text: "A confirm-or-reschedule reminder the day before and a nudge two hours before. Freed slots go to the next patient.", mock: <ReminderMock />, span: "lg:col-span-2" },
  { title: "Doctor running late?", text: "One tap updates every waiting patient and lets them pick a new time.", mock: <DelayMock />, span: "lg:col-span-2" },
  { title: "Fee by UPI while booking", text: "Collect the consultation fee in the chat. The money goes to your account and the slot confirms itself.", mock: <PaymentMock />, span: "lg:col-span-2" },
  { title: "Reports, Rx and bills", text: "Send lab reports and prescriptions on WhatsApp as soon as they're ready.", mock: <ReportMock />, span: "lg:col-span-2" },
  { title: "Never plays doctor", text: "No medical advice. Symptoms go to your staff with the full chat, and emergency words bring up 108 at once.", mock: <SafetyMock />, span: "lg:col-span-2" },
];

type Cell = true | false | string;
const COMPARE: { row: string; phone: Cell; generic: Cell; us: Cell }[] = [
  { row: "Answers patients at 11 PM", phone: false, generic: true, us: true },
  { row: "Books into your doctors' real timings, slots and tokens", phone: "By hand", generic: "Build it yourself", us: true },
  { row: "Live OPD token queue on the patient's phone", phone: false, generic: false, us: true },
  { row: "Tells every waiting patient when the doctor is late", phone: "One call at a time", generic: false, us: "One tap" },
  { row: "Medical questions and emergencies go to your staff", phone: true, generic: "Depends on setup", us: "Built in" },
  { row: "Reception screen with Call next and walk-in tokens", phone: false, generic: false, us: true },
  { row: "Ready for a clinic on day one", phone: true, generic: "Weeks of flow building", us: true },
];

const PLANS = [
  { name: "Starter", price: "₹1,499", for: "Solo doctor clinics", items: ["1 doctor, 2 staff logins", "300 AI conversations a month", "Booking, tokens, reminders", "Team inbox and daily summary"] },
  { name: "Clinic", price: "₹3,499", for: "Polyclinics, dental, child care", items: ["Up to 5 doctors, 8 staff", "1,500 AI conversations a month", "UPI booking fee and refunds", "Recall and follow-up messages", "Google review requests"], featured: true },
  { name: "Hospital", price: "₹8,999+", for: "Nursing homes and hospitals", items: ["Unlimited doctors", "Departments and branches on one number", "API for your hospital software", "Priority support"] },
];

const FAQ = [
  { q: "Do patients need to download an app?", a: "No. Everything happens in WhatsApp, which your patients already use every day." },
  { q: "Can the assistant give wrong medical advice?", a: "It doesn't give medical advice at all. Anything about symptoms, medicines or reports is handed to your staff with the full chat, and emergency words trigger the 108 ambulance number immediately." },
  { q: "What about WhatsApp's own charges?", a: "Meta charges per message for reminders and alerts — about 12 paise for a reminder in India. We pass these on at cost and show you the estimate before any broadcast." },
  { q: "Is patient data safe?", a: "Data is stored in India, encrypted, and visible only to your clinic's team. Patients give consent before anything is saved and can opt out by replying STOP." },
  { q: "We already use clinic software. Do we have to switch?", a: "No. CareChat can run on its own or connect to your existing system through our API, so bookings and reports flow both ways." },
  { q: "How long does setup take?", a: "Most clinics are live within a day. We set it up with you on a call — no technical knowledge needed." },
];

function Mark({ v }: { v: Cell }) {
  if (v === true) return <span className="inline-grid h-7 w-7 place-items-center rounded-full bg-pulse-100 text-pulse-700"><Check size={16} strokeWidth={2.6} aria-label="Yes" /></span>;
  if (v === false) return <span className="inline-grid h-7 w-7 place-items-center rounded-full bg-ink-100/70 text-ink-500"><X size={15} strokeWidth={2.4} aria-label="No" /></span>;
  return <span className="text-[13px] leading-snug">{v}</span>;
}

export default function Home() {
  return (
    <div className="bg-paper text-ink-900">
      {/* ---------- Top bar: its own white layer above the banner ---------- */}
      <header className="sticky top-0 z-40 border-b border-ink-100 bg-white/95 shadow-[0_6px_24px_-18px_rgba(12,42,49,0.45)] backdrop-blur">
        <div className="mx-auto flex max-w-[1280px] items-center gap-6 px-5 py-3.5 sm:px-8">
          <Link href="/" aria-label="CareChat home"><Logo size="lg" /></Link>
          <nav className="ml-6 hidden gap-7 text-[14px] font-medium text-ink-700 md:flex" aria-label="Sections">
            <a href="#features" className="hover:text-ink-900">Features</a>
            <a href="#compare" className="hover:text-ink-900">Why CareChat</a>
            <a href="#pricing" className="hover:text-ink-900">Pricing</a>
            <a href="#faq" className="hover:text-ink-900">FAQ</a>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Link href="/login/" className="hidden h-10 items-center rounded-xl px-4 text-[14px] font-medium text-ink-700 hover:bg-paper sm:flex">Sign in</Link>
            <Link href="/signup/" className="hidden h-10 items-center rounded-xl bg-white px-4 text-[14px] font-semibold text-ink-900 ring-1 ring-ink-100 hover:ring-ink-300 lg:flex">Start free trial</Link>
            <Link href="/login/?demo=1" className="flex h-10 items-center whitespace-nowrap rounded-xl bg-ink-900 px-4 text-[14px] font-semibold text-white hover:bg-ink-800"><span className="sm:hidden">Live demo</span><span className="hidden sm:inline">Try the live demo</span></Link>
          </div>
        </div>
      </header>

      {/* ---------- Hero ---------- */}
      <div className="relative overflow-hidden border-b border-ink-100 bg-[linear-gradient(180deg,#eef7f3_0%,#f5f9f8_60%,#ffffff_100%)]">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(12,42,49,0.07)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(180deg,#000_30%,transparent_85%)]" />
        <div aria-hidden className="pointer-events-none absolute -right-40 -top-40 h-[640px] w-[640px] rounded-full bg-[radial-gradient(circle,rgba(22,192,122,0.18),transparent_62%)]" />
        <div aria-hidden className="pointer-events-none absolute -left-40 top-40 h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(255,181,71,0.12),transparent_62%)]" />


        <section className="relative mx-auto grid max-w-[1280px] items-center gap-12 px-5 pb-16 pt-8 sm:px-8 lg:grid-cols-[0.92fr_1.08fr] lg:gap-10 lg:pb-20 lg:pt-12">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-[12.5px] font-semibold text-ink-700 ring-1 ring-ink-100">
              <span className="h-2 w-2 rounded-full bg-pulse-500" />AI front desk for clinics and hospitals
            </p>
            <h1 className="mt-6 font-display text-[46px] font-bold leading-[0.98] tracking-[-0.035em] text-ink-900 sm:text-[68px]">
              Every WhatsApp answered. <span className="text-[#5f8c85]">Every OPD slot filled.</span>
            </h1>
            <p className="mt-6 max-w-[34rem] text-[18px] leading-relaxed text-ink-700">
              CareChat is the AI receptionist on your clinic&apos;s WhatsApp. It books appointments and OPD tokens, shares the live queue,
              sends reminders and reports, and understands voice notes in Hindi, Odia and other Indian languages. Live in a day.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/login/?demo=1" className="flex h-[52px] items-center gap-2 rounded-xl bg-ink-900 px-6 text-[16px] font-semibold text-white shadow-[0_14px_30px_-12px_rgba(12,42,49,0.6)] hover:bg-ink-800">
                Open the demo clinic <ArrowRight size={18} aria-hidden />
              </Link>
              <Link href="/signup/" className="flex h-[52px] items-center rounded-xl bg-white px-6 text-[16px] font-semibold text-ink-900 ring-1 ring-ink-100 hover:ring-ink-300">Start 14-day free trial</Link>
            </div>
            <p className="mt-5 text-[14px] text-ink-500">
              Prefer a chat? <a href={waLink("Hi CareChat team, I'd like to know more for my clinic.")} target="_blank" rel="noopener" className="font-semibold text-ink-900 underline underline-offset-4 decoration-ink-300 hover:decoration-ink-900">Talk to us on WhatsApp</a>{" "}
              or <button onClick={openPia} className="font-semibold text-ink-900 underline underline-offset-4 decoration-ink-300 hover:decoration-ink-900">ask Pia</button>.
            </p>
            <ul className="mt-10 grid max-w-[34rem] gap-x-6 gap-y-3 border-t border-ink-100 pt-6 text-[13.5px] text-ink-700 sm:grid-cols-3">
              <li className="flex items-center gap-2"><ShieldCheck size={17} className="shrink-0 text-pulse-600" aria-hidden />Official WhatsApp Business API</li>
              <li className="flex items-center gap-2"><MapPin size={17} className="shrink-0 text-pulse-600" aria-hidden />Patient data stored in India</li>
              <li className="flex items-center gap-2"><Smartphone size={17} className="shrink-0 text-pulse-600" aria-hidden />No app for patients to install</li>
            </ul>
          </div>
          <HeroSimulator />
        </section>

        <div className="relative mx-auto max-w-[1280px] px-5 pb-14 sm:px-8">
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-ink-100 ring-1 ring-ink-100 lg:grid-cols-4">
            {[
              ["24×7", "replies, including nights and Sundays"],
              ["< 5 sec", "to answer a patient on WhatsApp"],
              ["10+", "Indian languages, typed or spoken"],
              ["1 day", "from sign-up to your first booking"],
            ].map(([k, v]) => (
              <div key={k} className="bg-white px-6 py-5">
                <dt className="font-display text-[30px] font-extrabold leading-none text-ink-900 tabular">{k}</dt>
                <dd className="mt-1.5 text-[13.5px] text-ink-500">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      {/* ---------- Languages: a dark band, so it reads as its own layer under the light hero ---------- */}
      <section className="relative bg-ink-900 text-white" aria-label="Languages CareChat understands">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.05)_1px,transparent_1px)] [background-size:18px_18px]" />
        <div className="relative mx-auto flex max-w-[1280px] flex-col gap-3 px-5 py-4 sm:px-8 lg:flex-row lg:items-center lg:gap-8">
          <div className="shrink-0 lg:w-[230px]">
            <p className="text-[12px] font-semibold text-pulse-500">Patients write or speak in</p>
            <p className="font-display text-[20px] font-bold leading-tight">10+ Indian languages</p>
          </div>
          <div className="min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]">
            <div className="flex w-max marquee">
              {[0, 1].map((copy) => (
                <ul key={copy} className="flex shrink-0 items-center gap-3 pr-3" aria-hidden={copy === 1}>
                  {GREETINGS.map(([word, lang], n) => (
                    <li key={lang} className={`flex items-center gap-3 whitespace-nowrap rounded-2xl px-3.5 py-1.5 ring-1 ${n % 2 ? "rounded-bl-md bg-white/[0.06] ring-white/10" : "rounded-br-md bg-pulse-500/15 ring-pulse-500/30"}`}>
                      <span className="text-[19px] font-semibold leading-tight sm:text-[21px]">{word}</span>
                      <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-semibold text-ink-100">{lang}</span>
                    </li>
                  ))}
                </ul>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ---------- A day at the front desk ---------- */}
      <section className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8 lg:py-24">
        <div className="grid gap-6 lg:grid-cols-[1fr_1.6fr] lg:items-end">
          <h2 className="font-display text-[36px] font-bold leading-[1.05] tracking-[-0.025em] sm:text-[46px]">One day at your front desk.</h2>
          <p className="max-w-xl text-[17px] leading-relaxed text-ink-700 lg:justify-self-end">Same clinic, same patients. The only difference is who answers WhatsApp.</p>
        </div>
        <div className="mt-12 overflow-hidden rounded-3xl bg-white ring-1 ring-ink-100">
          <div className="hidden grid-cols-[124px_1fr_1fr] border-b border-ink-100 text-[13px] font-semibold md:grid">
            <span className="px-6 py-4 text-ink-500">Time</span>
            <span className="px-6 py-4 text-ink-500">Without CareChat</span>
            <span className="flex items-center gap-2 bg-pulse-100/60 px-6 py-4 text-pulse-700">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/carechat-mark.png" alt="" className="h-5 w-5" /> With CareChat
            </span>
          </div>
          <ol>
            {DAY.map((d) => (
              <li key={d.time} className="grid border-b border-ink-100 last:border-0 md:grid-cols-[124px_1fr_1fr]">
                <span className="flex items-center gap-2 whitespace-nowrap px-6 pt-5 font-display text-[15px] font-bold tabular text-ink-900 md:py-6"><Clock3 size={15} className="text-ink-300 md:hidden" aria-hidden />{d.time}</span>
                <p className="px-6 py-3 text-[15px] leading-relaxed text-ink-500 md:py-6"><span className="mr-2 font-semibold text-coral-600 md:hidden">Without:</span>{d.before}</p>
                <p className="bg-pulse-100/40 px-6 py-4 text-[15px] font-medium leading-relaxed text-ink-900 md:bg-pulse-100/60 md:py-6"><span className="mr-2 font-semibold text-pulse-700 md:hidden">With CareChat:</span>{d.after}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------- Features ---------- */}
      <section id="features" className="scroll-mt-24 border-y border-ink-100 bg-[#eef5f2]">
        <div className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8 lg:py-24">
          <h2 className="max-w-3xl font-display text-[36px] font-bold leading-[1.05] tracking-[-0.025em] sm:text-[46px]">
            Everything your front desk does on the phone, done on WhatsApp.
          </h2>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
            {TILES.map((t) => (
              <article key={t.title} className={`flex flex-col rounded-3xl bg-white p-5 ring-1 ring-ink-100 ${t.span}`}>
                <div className="flex min-h-[176px] flex-col justify-center">{t.mock}</div>
                <h3 className="mt-5 font-display text-[20px] font-bold leading-tight">{t.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-ink-700">{t.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Reception view ---------- */}
      <section className="bg-ink-900 text-white">
        <div className="mx-auto grid max-w-[1240px] items-center gap-12 px-5 py-20 sm:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:py-24">
          <div>
            <h2 className="font-display text-[36px] font-bold leading-[1.05] tracking-[-0.025em] sm:text-[46px]">Your reception sees it all, live.</h2>
            <p className="mt-5 text-[17px] leading-relaxed text-ink-100/80">
              One screen per doctor: who has arrived, who&apos;s inside, who is next. Tap “Call next” and every waiting patient&apos;s
              WhatsApp updates. Walk-ins get a token in seconds, and chats that need a person land at the top of a shared inbox.
            </p>
            <Link href="/login/?demo=1" className="mt-8 inline-flex h-12 items-center rounded-xl bg-amber-led px-6 text-[15px] font-semibold text-ink-950 hover:brightness-105">See the reception screen</Link>
          </div>
          <div className="overflow-hidden rounded-2xl shadow-[0_40px_90px_-40px_rgba(0,0,0,0.8)] ring-1 ring-white/10">
            <div className="led-panel flex items-center gap-4 px-6 py-5">
              <div className="flex-1">
                <p className="text-[16px] font-semibold">Dr. Rohan Patnaik</p>
                <p className="text-[13px] text-ink-300">Paediatrician · 9 of 24 seen</p>
              </div>
              <div className="text-right">
                <p className="led-text text-[12px]">Now serving</p>
                <p className="led-digits led-digits-sm font-display text-[64px] font-extrabold leading-[0.9] tabular">10</p>
              </div>
            </div>
            <ul className="divide-y divide-ink-100 bg-white text-ink-900">
              {[
                ["11", "Aarav Nayak · 6", "Arrived", "~8 min", true],
                ["12", "Ishita Pradhan · 4", "Arrived", "~16 min", true],
                ["13", "Riya Das · 9", "On the way", "~24 min", false],
                ["14", "Kabir Sahu · 2", "Booked on WhatsApp", "~32 min", false],
              ].map(([tok, name, st, eta, arrived]) => (
                <li key={tok as string} className="flex items-center gap-4 px-6 py-3.5">
                  <span className={`grid h-9 w-9 place-items-center rounded-lg font-display font-bold tabular ${arrived ? "bg-pulse-100 text-pulse-700" : "bg-ink-100/60 text-ink-700"}`}>{tok}</span>
                  <span className="flex-1 text-[14px] font-medium">{name}</span>
                  <span className="hidden text-[13px] text-ink-500 sm:inline">{st}</span>
                  <span className="w-16 text-right text-[13px] tabular text-ink-500">{eta}</span>
                </li>
              ))}
            </ul>
            <div className="flex items-center justify-between gap-3 bg-paper px-6 py-3.5">
              <span className="text-[13px] text-ink-500">4 waiting · 2 arrived</span>
              <span className="rounded-lg bg-ink-900 px-4 py-2 text-[13px] font-semibold text-white">Call next</span>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Comparison ---------- */}
      <section id="compare" className="mx-auto max-w-[1240px] scroll-mt-24 px-5 py-20 sm:px-8 lg:py-24">
        <h2 className="max-w-3xl font-display text-[36px] font-bold leading-[1.05] tracking-[-0.025em] sm:text-[46px]">Built for an OPD, not for an online shop.</h2>
        <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-ink-700">
          Most WhatsApp tools are made for selling. CareChat knows doctors, timings, tokens and waiting rooms from the first day.
        </p>
        <div className="mt-12 overflow-x-auto rounded-3xl bg-white ring-1 ring-ink-100">
          <table className="w-full min-w-[720px] text-left">
            <thead>
              <tr className="border-b border-ink-100 text-[13px]">
                <th scope="col" className="px-6 py-5 font-semibold text-ink-500">What your clinic needs</th>
                <th scope="col" className="w-[17%] px-4 py-5 text-center font-semibold text-ink-500">Phone and register</th>
                <th scope="col" className="w-[17%] px-4 py-5 text-center font-semibold text-ink-500">General WhatsApp chatbot</th>
                <th scope="col" className="w-[19%] bg-ink-900 px-4 py-5 text-center font-semibold text-white">
                  <span className="inline-flex items-center gap-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/brand/carechat-mark.png" alt="" className="h-5 w-5" />CareChat
                  </span>
                </th>
              </tr>
            </thead>
            <tbody>
              {COMPARE.map((c) => (
                <tr key={c.row} className="border-b border-ink-100 last:border-0">
                  <th scope="row" className="px-6 py-4 text-[15px] font-medium text-ink-900">{c.row}</th>
                  <td className="px-4 py-4 text-center text-ink-500"><Mark v={c.phone} /></td>
                  <td className="px-4 py-4 text-center text-ink-500"><Mark v={c.generic} /></td>
                  <td className="bg-ink-900 px-4 py-4 text-center font-semibold text-white"><Mark v={c.us} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* ---------- How it works ---------- */}
      <section id="how" className="scroll-mt-24 border-y border-ink-100 bg-white">
        <div className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8 lg:py-24">
          <h2 className="font-display text-[36px] font-bold tracking-[-0.025em] sm:text-[46px]">Live in a day</h2>
          <ol className="mt-12 grid gap-5 md:grid-cols-3">
            <Step n={1} title="Connect your WhatsApp number" text="We guide you through Meta's official sign-up. Use your clinic number or a new one.">
              <div className="flex items-center gap-3 rounded-2xl bg-white p-4 ring-1 ring-ink-100">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-[#25d366] text-white"><Lock size={17} aria-hidden /></span>
                <span className="flex-1"><span className="block text-[13px] font-semibold">WhatsApp Business</span><span className="block text-[12px] text-ink-500 tabular">+91 98765 43210</span></span>
                <span className="rounded-full bg-pulse-100 px-2.5 py-1 text-[11px] font-semibold text-pulse-700">Connected</span>
              </div>
            </Step>
            <Step n={2} title="Add doctors, fees and timings" text="Slots or tokens, morning and evening OPD, leaves and holidays. Set them once and the assistant follows them.">
              <div className="rounded-2xl bg-white p-4 ring-1 ring-ink-100">
                <p className="flex items-center gap-2 text-[13px] font-semibold"><Stethoscope size={15} className="text-pulse-600" aria-hidden />Dr. Ananya Mishra · ₹500</p>
                <div className="mt-3 grid grid-cols-7 gap-1 text-center text-[11px] font-semibold" aria-hidden>
                  {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <span key={i} className={`rounded-md py-1.5 ${i < 6 ? "bg-pulse-100 text-pulse-700" : "bg-paper text-ink-300"}`}>{d}</span>)}
                </div>
                <p className="mt-2 text-[12px] text-ink-500">10:00–1:30 · 5:00–8:30 · tokens</p>
              </div>
            </Step>
            <Step n={3} title="Put up the QR standee" text="Patients scan, say hi, and book. Your reception watches the queue fill on the dashboard.">
              <div className="flex items-center gap-4 rounded-2xl bg-ink-900 p-4 text-white">
                <span className="grid h-16 w-16 place-items-center rounded-xl bg-white text-ink-900"><QrCode size={44} aria-hidden /></span>
                <span><span className="block text-[13px] font-semibold">Scan to book on WhatsApp</span><span className="block text-[12px] text-ink-300">Sunrise Clinic · no app needed</span></span>
              </div>
            </Step>
          </ol>
        </div>
      </section>

      {/* ---------- Pricing ---------- */}
      <section id="pricing" className="mx-auto max-w-[1240px] scroll-mt-24 px-5 py-20 sm:px-8 lg:py-24">
        <h2 className="font-display text-[36px] font-bold tracking-[-0.025em] sm:text-[46px]">Simple monthly plans</h2>
        <p className="mt-3 max-w-2xl text-[16px] text-ink-700">Prices are per month plus GST. WhatsApp message charges from Meta are passed on at cost. Pay yearly and get 2 months free.</p>
        <div className="mt-12 grid gap-5 lg:grid-cols-3">
          {PLANS.map((p) => (
            <div key={p.name} className={`relative flex flex-col rounded-3xl p-7 ${p.featured ? "bg-ink-900 text-white shadow-[0_40px_80px_-40px_rgba(12,42,49,0.8)] lg:-my-3 lg:py-10" : "bg-white ring-1 ring-ink-100"}`}>
              {p.featured && <span className="absolute right-6 top-6 rounded-full bg-amber-led px-3 py-1 text-[12px] font-bold text-ink-950">Best for most clinics</span>}
              <h3 className="font-display text-[22px] font-bold">{p.name}</h3>
              <p className={`text-[14px] ${p.featured ? "text-ink-300" : "text-ink-500"}`}>{p.for}</p>
              <p className={`mt-6 font-display text-[46px] font-extrabold leading-none tabular ${p.featured ? "text-amber-led" : ""}`}>{p.price}<span className={`ml-1 text-[15px] font-medium ${p.featured ? "text-ink-300" : "text-ink-500"}`}>/month</span></p>
              <ul className={`mt-6 grid gap-2.5 text-[15px] ${p.featured ? "text-ink-100" : "text-ink-700"}`}>
                {p.items.map((it) => <li key={it} className="flex gap-2.5"><Check size={17} className="mt-0.5 shrink-0 text-pulse-500" aria-hidden />{it}</li>)}
              </ul>
              <Link href="/signup/"
                className={`mt-8 flex h-12 items-center justify-center rounded-xl text-[15px] font-semibold transition ${p.featured ? "bg-pulse-500 text-ink-950 hover:bg-pulse-100" : "bg-ink-900 text-white hover:bg-ink-800"}`}>
                Start 14-day free trial
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- FAQ ---------- */}
      <section id="faq" className="scroll-mt-24 border-t border-ink-100 bg-white">
        <div className="mx-auto grid max-w-[1240px] gap-10 px-5 py-20 sm:px-8 lg:grid-cols-[0.8fr_1.2fr] lg:py-24">
          <div>
            <h2 className="font-display text-[36px] font-bold leading-[1.05] tracking-[-0.025em] sm:text-[46px]">Questions clinics ask</h2>
            <p className="mt-4 text-[16px] text-ink-700">
              Something else? <button onClick={openPia} className="font-semibold text-pulse-700 underline underline-offset-4 decoration-pulse-500/40 hover:decoration-pulse-600">Ask Pia</button>, our assistant, or{" "}
              <a href={waLink("Hi CareChat team, I have a question.")} target="_blank" rel="noopener" className="font-semibold text-pulse-700 underline underline-offset-4 decoration-pulse-500/40 hover:decoration-pulse-600">message us on WhatsApp</a>.
            </p>
          </div>
          <div className="divide-y divide-ink-100 border-y border-ink-100">
            {FAQ.map((f) => (
              <details key={f.q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[17px] font-semibold">
                  {f.q}
                  <span aria-hidden className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-ink-100/70 text-[18px] transition group-open:rotate-45 group-open:bg-pulse-500 group-open:text-white">+</span>
                </summary>
                <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ink-700">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Closing ---------- */}
      <section className="relative overflow-hidden bg-[linear-gradient(115deg,#0f5a63_0%,#13886f_55%,#16c07a_100%)] text-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/carechat-mark.png" alt="" aria-hidden className="pointer-events-none absolute -right-16 -top-10 h-[340px] w-[340px] opacity-[0.12] [filter:brightness(0)_invert(1)]" />
        <div className="relative mx-auto flex max-w-[1240px] flex-col items-start gap-8 px-5 py-20 sm:px-8 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="max-w-2xl font-display text-[36px] font-bold leading-[1.05] tracking-[-0.025em] sm:text-[48px]">See your clinic running on WhatsApp in 5 minutes.</h2>
            <p className="mt-4 text-[17px] text-white/85">Open the demo clinic, book as a patient, then call the next token as reception.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/login/?demo=1" className="flex h-[52px] items-center rounded-xl bg-white px-6 text-[16px] font-semibold text-ink-900 hover:bg-paper">Open the demo clinic</Link>
            <a href={waLink("Hi CareChat team, I'd like a demo for my clinic.")} target="_blank" rel="noopener" className="flex h-[52px] items-center rounded-xl bg-ink-900 px-6 text-[16px] font-semibold text-white hover:bg-ink-800">Message us on WhatsApp</a>
          </div>
        </div>
      </section>

      <footer className="bg-ink-950 text-ink-300">
        <div className="mx-auto grid max-w-[1240px] gap-8 px-5 py-12 text-[14px] sm:px-8 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Logo tone="light" />
            <p className="mt-4 max-w-sm leading-relaxed">WhatsApp front desk for clinics and hospitals in India. Built by <a href={SITE.companyUrl} className="text-white hover:underline">{SITE.company}</a>.</p>
          </div>
          <div>
            <p className="font-semibold text-white">Contact</p>
            <p className="mt-3"><a href={`mailto:${SITE.email}`} className="hover:text-white">{SITE.email}</a></p>
            {SITE.phones.map((ph) => <p key={ph} className="mt-1 tabular"><a href={`tel:${ph.replace(/\s/g, "")}`} className="hover:text-white">{ph}</a></p>)}
          </div>
          <div>
            <p className="font-semibold text-white">Product</p>
            <p className="mt-3"><Link href="/login/?demo=1" className="hover:text-white">Live demo</Link></p>
            <p className="mt-1"><Link href="/signup/" className="hover:text-white">Create an account</Link></p>
            <p className="mt-1"><Link href="/login/" className="hover:text-white">Clinic sign-in</Link></p>
            <p className="mt-1"><a href="#pricing" className="hover:text-white">Pricing</a></p>
            <p className="mt-1"><Link href="/terms/" className="hover:text-white">Terms</Link> · <Link href="/privacy/" className="hover:text-white">Privacy</Link></p>
          </div>
        </div>
        <p className="border-t border-ink-800 px-5 py-5 text-center text-[13px]">© {new Date().getFullYear()} {SITE.name} · {SITE.domain}</p>
      </footer>

      <Pia />
    </div>
  );
}

function Step({ n, title, text, children }: { n: number; title: string; text: string; children: ReactNode }) {
  return (
    <li className="flex flex-col rounded-3xl bg-paper p-5 ring-1 ring-ink-100">
      <div className="min-h-[120px]">{children}</div>
      <span className="mt-6 grid h-10 w-10 place-items-center rounded-xl bg-amber-led/25 font-display text-[18px] font-extrabold text-[#8a5200] tabular">{n}</span>
      <h3 className="mt-4 font-display text-[20px] font-bold">{title}</h3>
      <p className="mt-2 text-[15px] leading-relaxed text-ink-700">{text}</p>
    </li>
  );
}
