"use client";

import { Eye, EyeOff, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Logo } from "@/components/Logo";
import { Pia } from "@/components/site/Pia";
import { ApiError, register } from "@/lib/api";
import { passwordProblem } from "@/lib/local";

const TYPES = [
  ["clinic", "Single-doctor clinic"], ["polyclinic", "Polyclinic"], ["dental", "Dental"],
  ["paediatric", "Child care"], ["nursing_home", "Nursing home"], ["hospital", "Hospital"], ["diagnostic", "Diagnostic centre"],
] as const;

const input =
  "h-12 w-full rounded-lg border border-[#cfdcd8] bg-white px-3.5 text-[15px] text-ink-900 outline-none transition placeholder:text-[#9db2ae] hover:border-[#b6c9c4] focus:border-[#0f6b50] focus:ring-[3px] focus:ring-[#f4b740]/30 aria-[invalid=true]:border-coral-600";

function Field({ label, error, children, htmlFor, note }: { label: string; error?: string; children: React.ReactNode; htmlFor: string; note?: React.ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={htmlFor} className="text-[14px] font-semibold text-ink-900">{label}</label>
      {children}
      {error ? <p className="text-[13px] text-coral-600">{error}</p> : note}
    </div>
  );
}

/* A fixed QR-like pattern so the standee looks printed, not iconified. Decorative only. */
function QrArt() {
  const n = 21;
  const cells: boolean[] = [];
  let seed = 7;
  for (let i = 0; i < n * n; i++) { seed = (seed * 1103515245 + 12345) % 2147483648; cells.push(seed % 3 === 0); }
  const finder = (x: number, y: number) => {
    for (const [ox, oy] of [[0, 0], [n - 7, 0], [0, n - 7]]) {
      if (x >= ox && x < ox + 7 && y >= oy && y < oy + 7) {
        const dx = x - ox, dy = y - oy;
        return dx === 0 || dx === 6 || dy === 0 || dy === 6 || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4) ? 1 : 0;
      }
    }
    return -1;
  };
  return (
    <svg viewBox={`0 0 ${n} ${n}`} className="h-full w-full" shapeRendering="crispEdges" aria-hidden>
      {Array.from({ length: n * n }).map((_, i) => {
        const x = i % n, y = Math.floor(i / n);
        const fz = finder(x, y);
        const on = fz === -1 ? cells[i] : fz === 1;
        return on ? <rect key={i} x={x} y={y} width="1" height="1" fill="#0c2a31" /> : null;
      })}
    </svg>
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
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setF({ ...f, [k]: e.target.value });
    if (errors[k] || errors.form) drop(k, "form");
  };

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

  const clinic = f.clinic.trim();
  const city = f.city.trim();

  return (
    <main className="min-h-dvh bg-white lg:grid lg:grid-cols-[1fr_1fr]">
      {/* Left: the thing you'll actually put on your reception desk */}
      <section className="relative overflow-hidden bg-[#0f3d3a] px-6 pb-10 text-[#f3ede1] pt-6 sm:px-10 lg:px-14">
        <div className="flex items-center justify-between">
          <Link href="/" aria-label="CareChat home"><Logo size="lg" tone="light" /></Link>
          <Link href="/" className="text-[14px] font-medium text-[#f3ede1]/80 underline-offset-4 hover:text-white hover:underline">Back to website</Link>
        </div>

        <div className="mt-10 max-w-[460px] lg:mt-14">
          <h1 className="font-serif text-[38px] font-semibold leading-[1.06] tracking-[-0.015em] text-[#f3ede1] sm:text-[50px]">
            Your clinic on WhatsApp by tomorrow.
          </h1>
          <p className="mt-5 text-[17px] leading-relaxed text-[#f3ede1]/75">
            Fill this in once. We set up your WhatsApp number with you, and you put a standee like this one at reception.
          </p>
        </div>

        {/* Standee */}
        <div className="relative mx-auto mt-10 hidden w-[290px] lg:block" aria-label="Preview of your clinic's QR standee">
          <div className="relative z-10 origin-bottom -rotate-[2.5deg] rounded-[6px] bg-white px-7 pb-6 pt-6 shadow-[0_40px_60px_-24px_rgba(0,0,0,0.6),10px_10px_0_-1px_rgba(244,183,64,0.9)]">
            <div className="flex items-center gap-3 border-b border-dashed border-[#cfdcd8] pb-4">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-ink-900 font-display text-[16px] font-bold text-white">
                {(clinic || "Your Clinic").split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase()}
              </span>
              <span className="min-w-0">
                <span className={`block truncate font-display text-[19px] font-bold leading-tight ${clinic ? "text-ink-900" : "text-[#9db2ae]"}`}>{clinic || "Your clinic name"}</span>
                <span className={`block truncate text-[13px] ${city ? "text-ink-700" : "text-[#9db2ae]"}`}>{city || "City"}</span>
              </span>
            </div>
            <p className="mt-5 font-serif text-[22px] font-semibold leading-[1.12] text-ink-900">Book your appointment on WhatsApp</p>
            <p className="mt-1.5 text-[13px] text-ink-700">Tokens, timings and reports. No app needed.</p>
            <div className="mx-auto mt-5 aspect-square w-[160px] rounded-md bg-white p-1.5 ring-1 ring-[#cfdcd8]">
              <QrArt />
            </div>
            <p className="mt-4 flex items-center justify-center gap-2 text-[13px] font-semibold text-[#128c7e]">
              <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2.1 1-2.4c.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.7-.1l.9-1.1c.2-.3.4-.2.7-.1l2 .9c.3.1.5.2.6.3.1.2.1.8-.1 1.4Z" /></svg>
              Scan with your phone camera
            </p>
          </div>
          {/* acrylic stand */}
          <div className="relative -mt-3 h-9 bg-[linear-gradient(180deg,rgba(255,255,255,0.8),rgba(255,255,255,0.35))] shadow-[0_14px_24px_-14px_rgba(12,42,49,0.5)]" style={{ clipPath: "polygon(6% 0, 94% 0, 100% 100%, 0 100%)" }} />
          <div className="mx-auto h-3 w-[86%] rounded-full bg-black/40 blur-md" />
        </div>

        <ol className="mt-10 grid max-w-[460px] gap-3 text-[15px] text-[#f3ede1]/85">
          {["Create your account (this page)", "Add your doctors and OPD timings", "We connect WhatsApp with you on a call"].map((t, i) => (
            <li key={t} className="flex items-start gap-3">
              <span className="mt-px grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#f4b740] text-[12px] font-bold text-[#0f3d3a]">{i + 1}</span>
              {t}
            </li>
          ))}
        </ol>
      </section>

      {/* Right: the form */}
      <section className="flex justify-center px-6 py-12 sm:px-10 lg:items-center lg:py-16">
        <div className="w-full max-w-[440px]">
          <h2 className="font-serif text-[34px] font-semibold tracking-[-0.01em] text-ink-900">Create your account</h2>
          <p className="mt-1.5 text-[15px] text-ink-700">
            14 days free, no card. Already registered? <Link href="/login/" className="font-semibold text-ink-900 underline decoration-[#f4b740] decoration-2 underline-offset-4">Sign in</Link>
          </p>

          <form onSubmit={submit} noValidate className="mt-8 grid gap-5">
            <Field label="Your name" htmlFor="su-name" error={errors.name}>
              <input id="su-name" className={input} autoComplete="name" placeholder="Dr. Priya Sahoo" value={f.name} onChange={set("name")} aria-invalid={!!errors.name || undefined} />
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Mobile number" htmlFor="su-phone" error={errors.phone}>
                <input id="su-phone" className={input} type="tel" inputMode="tel" autoComplete="tel" placeholder="98765 43210" value={f.phone} onChange={set("phone")} aria-invalid={!!errors.phone || undefined} />
              </Field>
              <Field label="Work email" htmlFor="su-email" error={errors.email}>
                <input id="su-email" className={input} type="email" autoComplete="email" placeholder="you@clinic.in" value={f.email} onChange={set("email")} aria-invalid={!!errors.email || undefined} />
              </Field>
            </div>
            <Field label="Password" htmlFor="su-password" error={errors.password} note={<p className="text-[13px] text-ink-500">At least 8 characters, with a number.</p>}>
              <div className="relative">
                <input id="su-password" className={`${input} pr-12`} type={show ? "text" : "password"} autoComplete="new-password" value={f.password}
                  onChange={(e) => { setF({ ...f, password: e.target.value }); if (errors.password) drop("password"); }} aria-invalid={!!errors.password || undefined} />
                <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"}
                  className="absolute right-1.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-md text-ink-500 hover:bg-paper hover:text-ink-900">
                  {show ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </Field>

            <hr className="my-1 border-[#e3ebe8]" />

            <Field label="Clinic or hospital name" htmlFor="su-clinic" error={errors.clinic}>
              <input id="su-clinic" className={input} autoComplete="organization" placeholder="Sunrise Clinic" value={f.clinic} onChange={set("clinic")} aria-invalid={!!errors.clinic || undefined} />
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="City" htmlFor="su-city" error={errors.city}>
                <input id="su-city" className={input} autoComplete="address-level2" placeholder="Bhubaneswar" value={f.city} onChange={set("city")} aria-invalid={!!errors.city || undefined} />
              </Field>
              <Field label="Type" htmlFor="su-type">
                <div className="relative">
                  <select id="su-type" className={`${input} appearance-none pr-10`} value={f.type} onChange={set("type")}>
                    {TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                  <svg className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-900" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden><path d="m6 9 6 6 6-6" /></svg>
                </div>
              </Field>
            </div>

            <label className="mt-1 flex items-start gap-3 text-[14px] text-ink-700">
              <input type="checkbox" className="mt-0.5 h-[18px] w-[18px] shrink-0 accent-[#0f6b50]" checked={agree} onChange={(e) => { setAgree(e.target.checked); if (errors.agree) drop("agree"); }} />
              <span>I agree to the <Link href="/terms/" className="font-medium text-ink-900 underline underline-offset-2">Terms</Link> and <Link href="/privacy/" className="font-medium text-ink-900 underline underline-offset-2">Privacy policy</Link>.</span>
            </label>
            {errors.agree && <p className="-mt-3 text-[13px] text-coral-600">{errors.agree}</p>}
            {errors.form && <p role="alert" className="rounded-lg border border-coral-600/30 bg-coral-100 px-4 py-3 text-[14px] text-coral-600">{errors.form}</p>}

            <button type="submit" disabled={busy}
              className="mt-1 flex h-12 items-center justify-center gap-2 rounded-lg bg-[#0f6b50] text-[15px] font-semibold text-white shadow-[0_2px_0_#0a4a38] transition hover:bg-[#0c5a44] active:translate-y-px disabled:opacity-70">
              {busy && <Loader2 size={18} className="animate-spin" />}{busy ? "Creating your account…" : "Create account"}
            </button>
          </form>

          <p className="mt-8 border-t border-[#e3ebe8] pt-6 text-[14px] text-ink-700">
            Rather talk to someone first? Call <a href="tel:+917978742766" className="font-semibold text-ink-900 tabular hover:underline">+91 79787 42766</a> or <Link href="/#contact" className="font-semibold text-ink-900 underline underline-offset-2">send us a message</Link>.
          </p>
        </div>
      </section>
      <Pia />
    </main>
  );
}
