"use client";

import {
  ArrowRight, Baby, BedDouble, Building2, Check, CheckCheck, Eye, EyeOff, Hospital, Loader2, MapPin, Microscope, QrCode, ShieldCheck, Smile, Sparkles, Stethoscope, Users,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Logo } from "@/components/Logo";
import { Pia } from "@/components/site/Pia";
import { ApiError, register } from "@/lib/api";
import { passwordProblem } from "@/lib/local";

const TYPES = [
  ["clinic", "Single doctor", Stethoscope], ["polyclinic", "Polyclinic", Users], ["dental", "Dental", Smile],
  ["paediatric", "Child care", Baby], ["nursing_home", "Nursing home", BedDouble], ["hospital", "Hospital", Hospital], ["diagnostic", "Diagnostics", Microscope],
] as const;

const field =
  "h-12 w-full rounded-xl bg-white/[0.05] px-4 text-[15px] text-white outline-none ring-1 ring-white/10 transition placeholder:text-ink-300/50 hover:ring-white/20 focus:bg-white/[0.08] focus:shadow-[0_0_0_6px_rgba(31,181,143,0.14)] focus:ring-2 focus:ring-pulse-500 aria-[invalid=true]:ring-coral-600";

function Field({ label, error, children, hint, htmlFor }: { label: string; error?: string; children: React.ReactNode; hint?: React.ReactNode; htmlFor?: string }) {
  const body = (
    <>
      {htmlFor ? <label htmlFor={htmlFor} className="text-[13px] font-medium text-ink-100/85">{label}</label> : <span className="text-[13px] font-medium text-ink-100/85">{label}</span>}
      {children}
      {error ? <span className="text-[12.5px] font-medium text-[#ff8a75]">{error}</span> : hint}
    </>
  );
  // With htmlFor the label points at one input only (the password field has a show/hide button beside it).
  return htmlFor ? <div className="grid gap-1.5">{body}</div> : <label className="grid gap-1.5">{body}</label>;
}

function Strength({ pw }: { pw: string }) {
  const score = [pw.length >= 8, /[A-Za-z]/.test(pw) && /\d/.test(pw), pw.length >= 12 || /[^A-Za-z0-9]/.test(pw)].filter(Boolean).length;
  const tone = score === 3 ? "bg-pulse-500 shadow-[0_0_10px_rgba(31,181,143,0.9)]" : score === 2 ? "bg-pulse-500/80" : "bg-amber-led shadow-[0_0_10px_rgba(255,181,71,0.8)]";
  return (
    <span className="flex items-center gap-2.5 text-[12px] text-ink-300" aria-live="polite">
      <span className="flex gap-1">{[0, 1, 2, 3].map((i) => <span key={i} className={`h-1 w-7 rounded-full transition-all duration-300 ${i < score + (score === 3 ? 1 : 0) ? tone : "bg-white/10"}`} />)}</span>
      {pw ? ["Too short", "Weak", "Good", "Strong"][score] : "At least 8 characters with a number"}
    </span>
  );
}

export default function SignupPage() {
  const router = useRouter();
  const [f, setF] = useState({ name: "", email: "", phone: "", password: "", clinic: "", type: "clinic", city: "" });
  const [agree, setAgree] = useState(false);
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const drop = (...keys: string[]) => setErrors((e) => Object.fromEntries(Object.entries(e).filter(([key]) => !keys.includes(key))));
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setF({ ...f, [k]: e.target.value });
    if (errors[k] || errors.form) drop(k, "form");
  };

  const steps = [
    f.name.trim().length >= 2, f.phone.replace(/\D/g, "").length >= 10, /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim()),
    !passwordProblem(f.password), f.clinic.trim().length >= 2, f.city.trim().length >= 2, agree,
  ];
  const done = steps.filter(Boolean).length;
  const pct = Math.round((done / steps.length) * 100);

  function validate() {
    const e: Record<string, string> = {};
    if (f.name.trim().length < 2) e.name = "Enter your full name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = "Enter a valid email address.";
    if (f.phone.replace(/\D/g, "").length < 10) e.phone = "Enter a 10-digit mobile number.";
    const pw = passwordProblem(f.password);
    if (pw) e.password = pw;
    if (f.clinic.trim().length < 2) e.clinic = "Enter your clinic or hospital name.";
    if (f.city.trim().length < 2) e.city = "Enter your city.";
    if (!agree) e.agree = "Please accept the terms to continue.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    setBusy(true);
    try {
      await register({ ...f, phone: f.phone.replace(/\D/g, "").slice(-10) });
      router.push("/onboarding/");
    } catch (err) {
      const a = err instanceof ApiError ? err : null;
      setErrors(a?.errors ? Object.fromEntries(Object.entries(a.errors).map(([k, v]) => [k, v[0]])) : { form: a?.message ?? "Couldn't create the account." });
      if (a?.errors && !Object.keys(a.errors).some((k) => k in f)) setErrors({ form: a.message });
      setBusy(false);
    }
  }

  const clinic = f.clinic.trim() || "Your clinic";
  const typeLabel = TYPES.find(([v]) => v === f.type)?.[1] ?? "";
  const initials = clinic.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();

  return (
    <main className="relative min-h-dvh overflow-hidden bg-ink-950 text-white">
      {/* Aurora + grid */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="aurora-a absolute -left-40 -top-40 h-[620px] w-[620px] rounded-full bg-[radial-gradient(circle,rgba(22,192,122,0.35),transparent_62%)] blur-2xl" />
        <div className="aurora-b absolute -bottom-56 right-[-10%] h-[680px] w-[680px] rounded-full bg-[radial-gradient(circle,rgba(15,90,99,0.7),transparent_62%)] blur-2xl" />
        <div className="aurora-c absolute left-[35%] top-[30%] h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(255,181,71,0.13),transparent_62%)] blur-2xl" />
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.045)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.045)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(ellipse_at_center,#000_20%,transparent_75%)]" />
      </div>

      <div className="relative mx-auto max-w-[1240px] px-5 sm:px-8">
        <header className="flex items-center justify-between py-6">
          <Link href="/" aria-label="CareChat home"><Logo tone="light" size="lg" /></Link>
          <p className="text-[14px] text-ink-300">
            <span className="hidden sm:inline">Already have an account? </span>
            <Link href="/login/" className="ml-1 inline-flex h-10 items-center rounded-xl bg-white/[0.06] px-4 font-semibold text-white ring-1 ring-white/15 transition hover:bg-white/[0.12]">Sign in</Link>
          </p>
        </header>

        <div className="grid items-start gap-10 pb-16 pt-4 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14 lg:pt-10">
          {/* Left: pitch + live workspace preview */}
          <section>
            <p className="inline-flex items-center gap-2 rounded-full bg-white/[0.06] px-3.5 py-1.5 text-[12.5px] font-semibold text-pulse-500 ring-1 ring-pulse-500/30">
              <Sparkles size={14} className="icon-pop" aria-hidden />14-day free trial · no card needed
            </p>
            <h1 className="mt-5 font-display text-[40px] font-bold leading-[1.02] tracking-[-0.03em] sm:text-[54px]">
              Build your clinic&apos;s <span className="bg-[linear-gradient(100deg,#1fb58f,#16c07a_40%,#ffb547)] bg-clip-text text-transparent">AI front desk</span>.
            </h1>
            <p className="mt-4 max-w-md text-[16.5px] leading-relaxed text-ink-100/75">Watch your workspace come together as you type. Two minutes now, and patients can book on WhatsApp after set-up.</p>

            {/* Hologram card */}
            <div className="relative mt-9 hidden lg:block" aria-hidden>
              <div className="absolute -inset-px rounded-[28px] bg-[linear-gradient(140deg,rgba(31,181,143,0.7),rgba(255,255,255,0.08)_40%,rgba(255,181,71,0.5))]" />
              <div className="relative overflow-hidden rounded-[27px] bg-ink-900/90 p-5 backdrop-blur">
                <div className="holo-sweep pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.06),transparent)]" />
                <div className="flex items-center gap-4">
                  <span className="grid h-14 w-14 place-items-center rounded-2xl bg-[linear-gradient(140deg,#16c07a,#0f5a63)] font-display text-[20px] font-bold shadow-[0_0_30px_-4px_rgba(31,181,143,0.8)]">{initials}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-display text-[22px] font-bold leading-tight">{clinic}</span>
                    <span className="mt-0.5 flex items-center gap-1.5 text-[13px] text-ink-300"><Building2 size={13} />{typeLabel}{f.city.trim() && <><span className="mx-1 text-white/20">|</span><MapPin size={13} />{f.city.trim()}</>}</span>
                  </span>
                  {/* Progress ring */}
                  <span className="relative grid h-16 w-16 place-items-center">
                    <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90">
                      <circle cx="18" cy="18" r="15.5" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="3" />
                      <circle cx="18" cy="18" r="15.5" fill="none" stroke="url(#ring)" strokeWidth="3" strokeLinecap="round" strokeDasharray={`${(pct / 100) * 97.4} 97.4`} className="transition-all duration-500" />
                      <defs><linearGradient id="ring" x1="0" x2="1"><stop offset="0" stopColor="#1fb58f" /><stop offset="1" stopColor="#ffb547" /></linearGradient></defs>
                    </svg>
                    <span className="font-display text-[14px] font-bold tabular">{pct}%</span>
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-[1fr_auto] gap-4">
                  <div className="chat-wall flex flex-col gap-2 rounded-2xl p-3 text-ink-900">
                    <span className="self-end rounded-2xl rounded-tr-md bg-[#d9f7e3] px-3 py-1.5 text-[12.5px]">Hi 👋</span>
                    <span className="max-w-[92%] rounded-2xl rounded-tl-md bg-white px-3 py-2 text-[12.5px] leading-snug">
                      Namaste 🙏 Welcome to <b>{clinic}</b>. How can I help you today?
                      <span className="mt-2 grid grid-cols-2 gap-1.5">
                        <span className="rounded-lg bg-pulse-600 py-1 text-center text-[11px] font-semibold text-white">Book appointment</span>
                        <span className="rounded-lg py-1 text-center text-[11px] font-semibold text-pulse-700 ring-1 ring-pulse-500/30">Timings</span>
                      </span>
                      <span className="mt-1 flex justify-end text-[9.5px] text-ink-500"><CheckCheck size={11} className="text-[#3b9be0]" /></span>
                    </span>
                  </div>
                  <div className="flex w-[118px] flex-col items-center justify-center gap-2 rounded-2xl bg-white/[0.05] p-3 ring-1 ring-white/10">
                    <span className="relative grid h-16 w-16 place-items-center overflow-hidden rounded-xl bg-white text-ink-900">
                      <QrCode size={46} />
                      <span className="qr-scan absolute inset-x-1 h-0.5 rounded-full bg-pulse-500 shadow-[0_0_10px_2px_rgba(31,181,143,0.8)]" />
                    </span>
                    <span className="text-center text-[11px] leading-tight text-ink-300">QR standee for your desk</span>
                  </div>
                </div>

                <ul className="mt-5 grid grid-cols-3 gap-2 text-[12px]">
                  {[["Account", steps.slice(0, 4).every(Boolean)], ["Clinic", steps[4] && steps[5]], ["Terms", agree]].map(([l, ok]) => (
                    <li key={l as string} className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 ring-1 transition ${ok ? "bg-pulse-500/15 text-pulse-500 ring-pulse-500/40" : "bg-white/[0.03] text-ink-300 ring-white/10"}`}>
                      {ok ? <Check size={13} strokeWidth={3} /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}{l as string}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <ul className="mt-8 grid gap-3 text-[14px] text-ink-100/80 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
              {[["No card needed", Sparkles], ["WhatsApp set up with our team", CheckCheck], ["Patient data stored in India", ShieldCheck]].map(([t, I]) => {
                const Icon = I as typeof Sparkles;
                return <li key={t as string} className="flex items-center gap-2"><Icon size={16} className="shrink-0 text-pulse-500" aria-hidden />{t as string}</li>;
              })}
            </ul>
          </section>

          {/* Right: glass form */}
          <section className="relative">
            <div aria-hidden className="absolute -inset-px rounded-[30px] bg-[linear-gradient(160deg,rgba(255,255,255,0.22),rgba(255,255,255,0.04)_45%,rgba(31,181,143,0.45))]" />
            <div className="relative rounded-[29px] bg-ink-900/70 p-6 shadow-[0_60px_120px_-50px_rgba(0,0,0,0.9)] backdrop-blur-xl sm:p-8">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-[26px] font-bold tracking-[-0.01em]">Create your clinic account</h2>
                <span className="hidden shrink-0 rounded-full bg-white/[0.06] px-3 py-1 text-[12px] font-semibold tabular text-ink-100 ring-1 ring-white/10 sm:inline">{done}/7</span>
              </div>
              <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/10" aria-hidden>
                <div className="h-full rounded-full bg-[linear-gradient(90deg,#1fb58f,#16c07a,#ffb547)] shadow-[0_0_12px_rgba(31,181,143,0.8)] transition-all duration-500" style={{ width: `${pct}%` }} />
              </div>

              <form onSubmit={submit} noValidate className="mt-7 grid gap-5">
                <fieldset className="grid gap-4">
                  <legend className="mb-3 flex items-center gap-2 text-[14px] font-semibold text-pulse-500"><span className="h-px w-5 bg-pulse-500" />About you</legend>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Your name" error={errors.name}>
                      <input className={field} autoComplete="name" placeholder="Dr. Priya Sahoo" value={f.name} onChange={set("name")} aria-invalid={!!errors.name || undefined} />
                    </Field>
                    <Field label="Mobile number" error={errors.phone}>
                      <span className="relative block">
                        <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[15px] text-ink-300">+91</span>
                        <input className={`${field} pl-12`} type="tel" inputMode="tel" autoComplete="tel-national" placeholder="98765 43210" value={f.phone} onChange={set("phone")} aria-invalid={!!errors.phone || undefined} />
                      </span>
                    </Field>
                  </div>
                  <Field label="Work email" error={errors.email}>
                    <input className={field} type="email" autoComplete="email" placeholder="you@yourclinic.in" value={f.email} onChange={set("email")} aria-invalid={!!errors.email || undefined} />
                  </Field>
                  <Field label="Password" htmlFor="su-password" error={errors.password} hint={<Strength pw={f.password} />}>
                    <span className="relative block">
                      <input id="su-password" className={`${field} pr-12`} type={show ? "text" : "password"} autoComplete="new-password" value={f.password}
                        onChange={(e) => { setF({ ...f, password: e.target.value }); if (errors.password) drop("password"); }} aria-invalid={!!errors.password || undefined} />
                      <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"}
                        className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-ink-300 hover:bg-white/10 hover:text-white">
                        {show ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </span>
                  </Field>
                </fieldset>

                <fieldset className="grid gap-4">
                  <legend className="mb-3 flex items-center gap-2 text-[14px] font-semibold text-pulse-500"><span className="h-px w-5 bg-pulse-500" />Your clinic</legend>
                  <div className="grid gap-4 sm:grid-cols-[1.4fr_1fr]">
                    <Field label="Clinic or hospital name" error={errors.clinic}>
                      <input className={field} autoComplete="organization" placeholder="Sunrise Clinic" value={f.clinic} onChange={set("clinic")} aria-invalid={!!errors.clinic || undefined} />
                    </Field>
                    <Field label="City" error={errors.city}>
                      <input className={field} autoComplete="address-level2" placeholder="Bhubaneswar" value={f.city} onChange={set("city")} aria-invalid={!!errors.city || undefined} />
                    </Field>
                  </div>
                  <div>
                    <span className="text-[13px] font-medium text-ink-100/85" id="type-label">Type</span>
                    <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-labelledby="type-label">
                      {TYPES.map(([v, l, I]) => {
                        const on = f.type === v;
                        return (
                          <button key={v} type="button" role="radio" aria-checked={on} onClick={() => setF({ ...f, type: v })}
                            className={`flex h-10 items-center gap-2 rounded-xl px-3.5 text-[13.5px] font-medium ring-1 transition ${on ? "bg-pulse-500/15 text-white ring-pulse-500 shadow-[0_0_18px_-4px_rgba(31,181,143,0.8)]" : "bg-white/[0.04] text-ink-100/80 ring-white/10 hover:bg-white/[0.08] hover:text-white"}`}>
                            <I size={15} className={on ? "text-pulse-500" : "text-ink-300"} aria-hidden />{l}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </fieldset>

                <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-white/[0.03] p-3.5 text-[14px] text-ink-100/85 ring-1 ring-white/10">
                  <input type="checkbox" className="peer sr-only" checked={agree} onChange={(e) => { setAgree(e.target.checked); if (errors.agree) drop("agree"); }} />
                  <span aria-hidden className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md ring-1 transition peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-pulse-500 ${agree ? "bg-pulse-500 text-ink-950 ring-pulse-500" : "bg-white/5 ring-white/25"}`}>
                    {agree && <Check size={14} strokeWidth={3.2} />}
                  </span>
                  <span>I agree to the <Link href="/terms/" className="font-semibold text-white underline decoration-white/30 underline-offset-4 hover:decoration-white">Terms of service</Link> and <Link href="/privacy/" className="font-semibold text-white underline decoration-white/30 underline-offset-4 hover:decoration-white">Privacy policy</Link>.</span>
                </label>
                {errors.agree && <p className="-mt-3 text-[12.5px] font-medium text-[#ff8a75]">{errors.agree}</p>}
                {errors.form && <p role="alert" className="rounded-xl bg-coral-600/15 px-4 py-3 text-[14px] text-[#ff8a75] ring-1 ring-coral-600/40">{errors.form}</p>}

                <button type="submit" disabled={busy}
                  className="btn-shine group relative flex h-[54px] items-center justify-center gap-2 overflow-hidden rounded-2xl bg-[linear-gradient(100deg,#16c07a,#1fb58f_45%,#13886f)] text-[16px] font-semibold text-ink-950 shadow-[0_18px_40px_-14px_rgba(31,181,143,0.9)] transition hover:brightness-110 disabled:opacity-70">
                  {busy ? <Loader2 size={18} className="animate-spin" /> : null}
                  {busy ? "Creating your workspace…" : "Create my clinic"}
                  {!busy && <ArrowRight size={18} className="transition group-hover:translate-x-1" aria-hidden />}
                </button>
                <p className="text-center text-[13px] text-ink-300">Prefer to talk first? <Link href="/#contact" className="font-semibold text-white hover:underline">Contact our team</Link></p>
              </form>
            </div>
          </section>
        </div>
      </div>
      <Pia />
    </main>
  );
}
