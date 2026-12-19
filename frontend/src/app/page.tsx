"use client";

import {
  BellRing, CalendarCheck, FileText, IndianRupee, Megaphone, Mic, ShieldCheck, Ticket, Users,
} from "lucide-react";
import Link from "next/link";
import { LiveDesk } from "@/components/login/LiveDesk";
import { Logo } from "@/components/Logo";
import { openPia, Pia } from "@/components/site/Pia";
import { SITE, waLink } from "@/lib/site";

const FEATURES = [
  { icon: CalendarCheck, title: "Booking in a few taps", text: "Patients pick the doctor, date and a time or token right inside WhatsApp — day or night, no phone call." },
  { icon: Ticket, title: "Live OPD queue", text: "Patients see “4 ahead, about 20 minutes” and get a message to come in when 3 are left. Your waiting room stays calm." },
  { icon: Mic, title: "Voice notes, any language", text: "Hindi, Odia, Bengali, Tamil, Telugu, Marathi and more. Elderly patients just speak; the assistant understands." },
  { icon: BellRing, title: "Fewer no-shows", text: "Confirm-or-reschedule reminder the day before, a nudge two hours before, and freed slots for the next patient." },
  { icon: Megaphone, title: "Doctor running late?", text: "One tap tells every waiting patient the new time and lets them reschedule. No angry waiting room." },
  { icon: IndianRupee, title: "UPI fee while booking", text: "Collect the consultation fee in WhatsApp. Money goes straight to your account; the slot confirms itself." },
  { icon: FileText, title: "Rx, reports and bills", text: "Send prescriptions and lab reports on WhatsApp the moment they're ready. No more “please resend my report”." },
  { icon: Users, title: "Whole family, one number", text: "“Book for my mother” just works — each family member keeps their own history." },
  { icon: ShieldCheck, title: "Safe by design", text: "Never gives medical advice. Medical questions, complaints and emergency words go straight to your staff." },
];

const STEPS = [
  { title: "Connect your WhatsApp number", text: "We guide you through Meta's official sign-up. Use your clinic number or a new one." },
  { title: "Add doctors, fees and timings", text: "Slots or tokens, morning and evening OPD, leaves and holidays — set once, the assistant follows them." },
  { title: "Put up the QR standee", text: "Patients scan, say hi, and book. Your reception watches the queue fill on the dashboard." },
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

export default function Home() {
  return (
    <div className="bg-paper text-ink-900">
      {/* Navigation + hero share the ink band */}
      <div className="relative overflow-hidden bg-ink-900 text-white">
        <div aria-hidden className="pointer-events-none absolute -right-48 -top-48 h-[620px] w-[620px] rounded-full bg-[radial-gradient(circle,rgba(31,181,143,0.22),transparent_65%)]" />
        <div aria-hidden className="pointer-events-none absolute -bottom-60 left-0 h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(255,157,28,0.11),transparent_65%)]" />

        <header className="relative mx-auto flex max-w-[1240px] items-center gap-6 px-5 py-5 sm:px-8">
          <Link href="/" aria-label="CareChat home"><Logo tone="light" /></Link>
          <nav className="ml-6 hidden gap-7 text-[14px] text-ink-100/80 md:flex" aria-label="Sections">
            <a href="#features" className="hover:text-white">Features</a>
            <a href="#how" className="hover:text-white">How it works</a>
            <a href="#pricing" className="hover:text-white">Pricing</a>
            <a href="#faq" className="hover:text-white">FAQ</a>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Link href="/login/" className="hidden h-10 items-center rounded-xl px-4 text-[14px] font-medium text-ink-100 hover:bg-ink-800 sm:flex">Sign in</Link>
            <Link href="/signup/" className="hidden h-10 items-center rounded-xl px-4 text-[14px] font-medium text-white ring-1 ring-white/25 hover:bg-ink-800 lg:flex">Start free trial</Link>
            <Link href="/login/?demo=1" className="flex h-10 items-center rounded-xl bg-pulse-500 px-4 text-[14px] font-semibold text-ink-950 hover:bg-pulse-100">Try the live demo</Link>
          </div>
        </header>

        <section className="relative mx-auto grid max-w-[1240px] items-center gap-12 px-5 pb-20 pt-10 sm:px-8 lg:grid-cols-[1fr_1.05fr] lg:pb-28 lg:pt-16">
          <div>
            <h1 className="font-display text-[44px] font-bold leading-[1.02] tracking-[-0.025em] sm:text-[62px]">
              The front desk your patients already have open.
            </h1>
            <p className="mt-6 max-w-[34rem] text-[18px] leading-relaxed text-ink-100/80">
              CareChat answers your clinic&apos;s WhatsApp 24×7 — booking appointments, giving OPD tokens, sending reminders and reports,
              in your patients&apos; own language. Your reception sees every booking and every queue move live.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/login/?demo=1" className="flex h-12 items-center rounded-xl bg-pulse-500 px-6 text-[15px] font-semibold text-ink-950 hover:bg-pulse-100">Open the demo clinic</Link>
              <Link href="/signup/" className="flex h-12 items-center rounded-xl px-6 text-[15px] font-semibold text-white ring-1 ring-white/25 hover:bg-ink-800">Start free trial</Link>
            </div>
            <p className="mt-6 text-[14px] text-ink-300">14-day free trial, no card needed. Want a guided tour? <button onClick={openPia} className="font-semibold text-white underline-offset-2 hover:underline">Book a walkthrough</button></p>
          </div>
          <LiveDesk />
        </section>
      </div>

      {/* Problem, stated in the clinic's own terms */}
      <section className="border-b border-ink-100 bg-white">
        <div className="mx-auto grid max-w-[1240px] gap-8 px-5 py-14 sm:px-8 md:grid-cols-3">
          {[
            ["Calls nobody could answer", "Reception is billing, registering walk-ins and answering the phone at once. After 8 PM, every enquiry waits till morning — or goes to the next clinic."],
            ["A crowded, impatient waiting room", "Nobody knows when their turn is, so everyone arrives early and asks the desk again and again."],
            ["Empty slots from no-shows", "Outpatient no-shows in India commonly run between 15% and 30%. Each one is a lost consultation."],
          ].map(([t, d]) => (
            <div key={t}>
              <h2 className="font-display text-[20px] font-bold">{t}</h2>
              <p className="mt-2 text-[15px] leading-relaxed text-ink-700">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-[1240px] scroll-mt-6 px-5 py-20 sm:px-8">
        <h2 className="max-w-2xl font-display text-[36px] font-bold leading-[1.08] tracking-[-0.02em] sm:text-[44px]">
          Everything your front desk does on the phone, done on WhatsApp.
        </h2>
        <div className="mt-12 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="border-t border-ink-100 pt-6">
              <Icon className="text-pulse-600" size={26} aria-hidden />
              <h3 className="mt-4 font-display text-[19px] font-bold">{title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-ink-700">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Reception view */}
      <section className="bg-ink-900 text-white">
        <div className="mx-auto grid max-w-[1240px] items-center gap-12 px-5 py-20 sm:px-8 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <h2 className="font-display text-[34px] font-bold leading-[1.08] tracking-[-0.02em] sm:text-[42px]">Your reception sees it all, live.</h2>
            <p className="mt-5 text-[17px] leading-relaxed text-ink-100/80">
              One screen per doctor: who has arrived, who&apos;s with the doctor, who is next. Tap “Call next” and every waiting patient&apos;s
              WhatsApp updates. Walk-ins get a token in seconds, and chats that need a human land at the top of a shared inbox.
            </p>
            <Link href="/login/?demo=1" className="mt-8 inline-flex h-12 items-center rounded-xl bg-amber-led px-6 text-[15px] font-semibold text-ink-950 hover:brightness-105">See the reception screen</Link>
          </div>
          <div className="overflow-hidden rounded-2xl ring-1 ring-white/10">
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
          </div>
        </div>
      </section>

      {/* How it works — a real sequence */}
      <section id="how" className="mx-auto max-w-[1240px] scroll-mt-6 px-5 py-20 sm:px-8">
        <h2 className="font-display text-[36px] font-bold tracking-[-0.02em] sm:text-[44px]">Live in a day</h2>
        <ol className="mt-12 grid gap-10 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="relative">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-amber-led/25 font-display text-[22px] font-extrabold text-[#8a5200] tabular">{i + 1}</span>
              <h3 className="mt-5 font-display text-[20px] font-bold">{s.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-ink-700">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Pricing */}
      <section id="pricing" className="scroll-mt-6 border-y border-ink-100 bg-white">
        <div className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8">
          <h2 className="font-display text-[36px] font-bold tracking-[-0.02em] sm:text-[44px]">Simple monthly plans</h2>
          <p className="mt-3 max-w-2xl text-[16px] text-ink-700">Prices are per month plus GST. WhatsApp message charges from Meta are passed on at cost. Pay yearly and get 2 months free.</p>
          <div className="mt-12 grid gap-5 lg:grid-cols-3">
            {PLANS.map((p) => (
              <div key={p.name} className={`flex flex-col rounded-3xl p-7 ${p.featured ? "bg-ink-900 text-white" : "bg-paper ring-1 ring-ink-100"}`}>
                <h3 className="font-display text-[22px] font-bold">{p.name}</h3>
                <p className={`text-[14px] ${p.featured ? "text-ink-300" : "text-ink-500"}`}>{p.for}</p>
                <p className={`mt-6 font-display text-[44px] font-extrabold leading-none tabular ${p.featured ? "text-amber-led" : ""}`}>{p.price}<span className={`ml-1 text-[15px] font-medium ${p.featured ? "text-ink-300" : "text-ink-500"}`}>/month</span></p>
                <ul className={`mt-6 grid gap-2.5 text-[15px] ${p.featured ? "text-ink-100" : "text-ink-700"}`}>
                  {p.items.map((it) => <li key={it} className="flex gap-2.5"><span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-pulse-500" />{it}</li>)}
                </ul>
                <Link href="/signup/"
                  className={`mt-8 flex h-12 items-center justify-center rounded-xl text-[15px] font-semibold transition ${p.featured ? "bg-pulse-500 text-ink-950 hover:bg-pulse-100" : "bg-ink-900 text-white hover:bg-ink-800"}`}>
                  Start 14-day free trial
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-[900px] scroll-mt-6 px-5 py-20 sm:px-8">
        <h2 className="font-display text-[36px] font-bold tracking-[-0.02em] sm:text-[44px]">Questions clinics ask us</h2>
        <div className="mt-10 divide-y divide-ink-100 border-y border-ink-100">
          {FAQ.map((f) => (
            <details key={f.q} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[17px] font-semibold">
                {f.q}
                <span aria-hidden className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-ink-100/70 text-[18px] transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-[15px] leading-relaxed text-ink-700">{f.a}</p>
            </details>
          ))}
        </div>
        <p className="mt-6 text-[15px] text-ink-700">
          Something else? <button onClick={openPia} className="font-semibold text-pulse-700 underline-offset-2 hover:underline">Ask Pia</button>, our assistant, at the bottom right.
        </p>
      </section>

      {/* Closing band */}
      <section className="bg-pulse-600 text-white">
        <div className="mx-auto flex max-w-[1240px] flex-col items-start gap-6 px-5 py-16 sm:px-8 lg:flex-row lg:items-center lg:justify-between">
          <h2 className="max-w-xl font-display text-[32px] font-bold leading-[1.1] tracking-[-0.02em] sm:text-[40px]">See your clinic running on WhatsApp in 5 minutes.</h2>
          <div className="flex flex-wrap gap-3">
            <Link href="/login/?demo=1" className="flex h-12 items-center rounded-xl bg-white px-6 text-[15px] font-semibold text-ink-900 hover:bg-paper">Open the demo clinic</Link>
            <a href={waLink("Hi CareChat team, I'd like a demo for my clinic.")} target="_blank" rel="noopener" className="flex h-12 items-center rounded-xl bg-ink-900 px-6 text-[15px] font-semibold text-white hover:bg-ink-800">Message us on WhatsApp</a>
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
            <p className="mt-3">{SITE.email}</p>
            {SITE.phones.map((ph) => <p key={ph} className="mt-1 tabular">{ph}</p>)}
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
