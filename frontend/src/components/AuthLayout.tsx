"use client";

import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Logo } from "./Logo";
import { Pia } from "./site/Pia";

/** Split layout for sign-up, password reset and set-up screens. */
export function AuthLayout({ aside, children, wide = false, pia = true }: { aside: React.ReactNode; children: React.ReactNode; wide?: boolean; pia?: boolean }) {
  return (
    <main className="flex min-h-dvh flex-col bg-paper lg:grid lg:grid-cols-[minmax(340px,0.8fr)_1.2fr]">
      <section className="relative overflow-hidden bg-ink-900 px-6 py-8 text-white sm:px-10 lg:px-12">
        <div aria-hidden className="pointer-events-none absolute -right-40 -top-40 h-[460px] w-[460px] rounded-full bg-[radial-gradient(circle,rgba(31,181,143,0.22),transparent_65%)]" />
        <div className="relative flex items-center justify-between">
          <Link href="/" aria-label="CareChat home"><Logo tone="light" /></Link>
          <Link href="/" className="text-[13px] text-ink-300 hover:text-white">Back to the website</Link>
        </div>
        <div className="relative mt-10 hidden lg:mt-24 lg:block">{aside}</div>
      </section>
      <section className="flex flex-1 items-start justify-center px-6 py-10 sm:px-10 lg:items-center lg:py-14">
        <div className={wide ? "w-full max-w-[640px]" : "w-full max-w-[420px]"}>{children}</div>
      </section>
      {pia && <Pia />}
    </main>
  );
}

export function AsideList({ title, items }: { title: string; items: string[] }) {
  return (
    <>
      <h2 className="max-w-sm font-display text-[34px] font-bold leading-[1.08] tracking-[-0.02em]">{title}</h2>
      <ul className="mt-8 grid max-w-sm gap-4 text-[15px] text-ink-100/85">
        {items.map((i) => (
          <li key={i} className="flex gap-3"><span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-pulse-500" />{i}</li>
        ))}
      </ul>
    </>
  );
}

export const authInput =
  "h-12 w-full rounded-xl border border-ink-100 bg-white px-4 text-[15px] text-ink-900 outline-none transition focus:border-pulse-500 focus:ring-4 focus:ring-pulse-100 aria-[invalid=true]:border-coral-600";

export function AuthField({ label, error, hint, children, right }: { label: string; error?: string | null; hint?: string; children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="relative">
      <label className="grid gap-1.5">
        <span className="text-[14px] font-medium text-ink-800">{label}</span>
        {children}
        {error ? <span className="text-[13px] text-coral-600">{error}</span> : hint ? <span className="text-[12px] text-ink-500">{hint}</span> : null}
      </label>
      {right && <span className="absolute right-0 top-0">{right}</span>}
    </div>
  );
}

export function PasswordInput({ value, onChange, autoComplete = "new-password", invalid, id }: { value: string; onChange: (v: string) => void; autoComplete?: string; invalid?: boolean; id?: string }) {
  const [show, setShow] = useState(false);
  return (
    <span className="relative block">
      <input id={id} type={show ? "text" : "password"} autoComplete={autoComplete} value={value} onChange={(e) => onChange(e.target.value)}
        aria-invalid={invalid || undefined} className={`${authInput} pr-12`} />
      <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"}
        className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-ink-500 hover:bg-ink-100/60">
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </span>
  );
}

export function StrengthMeter({ password }: { password: string }) {
  const score = [password.length >= 8, /[A-Za-z]/.test(password) && /\d/.test(password), password.length >= 12 || /[^A-Za-z0-9]/.test(password)].filter(Boolean).length;
  const label = ["Too short", "Weak", "Good", "Strong"][score];
  return (
    <span className="flex items-center gap-2 text-[12px] text-ink-500" aria-live="polite">
      <span className="flex gap-1">{[0, 1, 2].map((i) => <span key={i} className={`h-1.5 w-8 rounded-full ${i < score ? (score === 3 ? "bg-pulse-600" : score === 2 ? "bg-pulse-500" : "bg-amber-led") : "bg-ink-100"}`} />)}</span>
      {password ? label : "At least 8 characters with a number"}
    </span>
  );
}
