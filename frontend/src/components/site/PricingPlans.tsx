"use client";

import { Building2, Check, Hospital, Stethoscope } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

const PLANS = [
  {
    name: "Starter", for: "Solo doctor clinics", icon: Stethoscope, monthly: 1499, plus: false,
    items: ["1 doctor, 2 staff logins", "300 AI conversations a month", "Booking, tokens, reminders", "Team inbox and daily summary"],
  },
  {
    name: "Clinic", for: "Polyclinics, dental, child care", icon: Building2, monthly: 3499, plus: false, featured: true,
    items: ["Up to 5 doctors, 8 staff", "1,500 AI conversations a month", "UPI booking fee and refunds", "Recall and follow-up messages", "Google review requests"],
  },
  {
    name: "Hospital", for: "Nursing homes and hospitals", icon: Hospital, monthly: 8999, plus: true,
    items: ["Unlimited doctors", "Departments and branches on one number", "API for your hospital software", "Priority support"],
  },
];

const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

export function PricingPlans() {
  const [yearly, setYearly] = useState(false);

  return (
    <div>
      {/* Billing switch */}
      <div className="flex justify-center">
        <div className="inline-flex items-center gap-1 rounded-full bg-white/10 p-1 ring-1 ring-white/15" role="radiogroup" aria-label="Billing period">
          {[["Monthly", false], ["Yearly · 2 months free", true]].map(([label, val]) => (
            <button key={label as string} type="button" role="radio" aria-checked={yearly === val} onClick={() => setYearly(val as boolean)}
              className={`h-10 rounded-full px-5 text-[14px] font-semibold transition ${yearly === val ? "bg-white text-ink-900 shadow" : "text-ink-100 hover:text-white"}`}>
              {label as string}
            </button>
          ))}
        </div>
      </div>

      {/* Plans: hovering one zooms it in and eases the others back */}
      <div className="group/plans mt-12 grid items-stretch gap-6 lg:grid-cols-3">
        {PLANS.map((p) => {
          const perMonth = yearly ? (p.monthly * 10) / 12 : p.monthly;
          const Icon = p.icon;
          return (
            <div key={p.name}
              className={`relative flex flex-col rounded-[28px] p-[1.5px] transition-all duration-300 ease-out will-change-transform
                lg:group-hover/plans:scale-[0.97] lg:group-hover/plans:opacity-80 lg:hover:!scale-[1.05] lg:hover:!opacity-100 hover:z-10
                ${p.featured ? "bg-[linear-gradient(140deg,#ffb547,#1fb58f_45%,#16c07a)] shadow-[0_40px_90px_-35px_rgba(31,181,143,0.7)]" : "bg-white/15 hover:shadow-[0_40px_90px_-35px_rgba(0,0,0,0.7)]"}`}>
              <div className={`flex h-full flex-col rounded-[27px] p-7 ${p.featured ? "bg-ink-900" : "bg-white text-ink-900"}`}>
                {p.featured && (
                  <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-amber-led px-4 py-1 text-[12px] font-bold text-ink-950 shadow-[0_8px_20px_-8px_rgba(255,181,71,0.9)]">
                    Best for most clinics
                  </span>
                )}
                <div className="flex items-center gap-3">
                  <span className={`grid h-12 w-12 place-items-center rounded-2xl ${p.featured ? "bg-pulse-500/15 text-pulse-500" : "bg-pulse-100 text-pulse-700"}`}><Icon size={22} aria-hidden /></span>
                  <div>
                    <h3 className={`font-display text-[24px] font-bold leading-tight ${p.featured ? "text-white" : ""}`}>{p.name}</h3>
                    <p className={`text-[14px] ${p.featured ? "text-ink-300" : "text-ink-500"}`}>{p.for}</p>
                  </div>
                </div>

                <div className="mt-7">
                  <p className={`flex items-end gap-1.5 font-display font-extrabold leading-none tabular ${p.featured ? "text-amber-led" : "text-ink-900"}`}>
                    <span key={`${p.name}-${yearly}`} className="animate-flip-in text-[52px]">{inr(perMonth)}{p.plus ? "+" : ""}</span>
                    <span className={`mb-1.5 text-[15px] font-medium ${p.featured ? "text-ink-300" : "text-ink-500"}`}>/month</span>
                  </p>
                  <p className={`mt-2 text-[13px] ${p.featured ? "text-ink-300" : "text-ink-500"}`}>
                    {yearly ? `${inr(p.monthly * 10)}${p.plus ? "+" : ""} billed yearly` : `About ${inr(p.monthly / 30)} a day, plus GST`}
                  </p>
                </div>

                <div className={`my-6 h-px ${p.featured ? "bg-white/10" : "bg-ink-100"}`} />

                <ul className={`grid flex-1 content-start gap-3 text-[15px] ${p.featured ? "text-ink-100" : "text-ink-700"}`}>
                  {p.items.map((it) => (
                    <li key={it} className="flex gap-3">
                      <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full ${p.featured ? "bg-pulse-500 text-ink-950" : "bg-pulse-100 text-pulse-700"}`}><Check size={13} strokeWidth={3} aria-hidden /></span>
                      {it}
                    </li>
                  ))}
                </ul>

                <Link href="/signup/"
                  className={`mt-8 flex h-12 items-center justify-center rounded-xl text-[15px] font-semibold transition ${p.featured ? "bg-pulse-500 text-ink-950 hover:bg-pulse-100" : "bg-ink-900 text-white hover:bg-ink-800"}`}>
                  Start 14-day free trial
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      <p className="mt-10 text-center text-[14px] text-ink-300">
        Every plan includes a set-up call with our team, a 14-day free trial and patient data stored in India. Prices plus GST; WhatsApp message charges from Meta at cost.
      </p>
    </div>
  );
}
