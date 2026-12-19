"use client";

import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AsideList, authInput, AuthField, AuthLayout, PasswordInput, StrengthMeter } from "@/components/AuthLayout";
import { ApiError, register } from "@/lib/api";
import { passwordProblem } from "@/lib/local";

const TYPES = [
  ["clinic", "Single-doctor clinic"], ["polyclinic", "Polyclinic / multi-doctor"], ["dental", "Dental clinic"],
  ["paediatric", "Child care clinic"], ["nursing_home", "Nursing home"], ["hospital", "Hospital"], ["diagnostic", "Diagnostic centre"],
];

export default function SignupPage() {
  const router = useRouter();
  const [f, setF] = useState({ name: "", email: "", phone: "", password: "", clinic: "", type: "clinic", city: "" });
  const [agree, setAgree] = useState(false);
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

  return (
    <AuthLayout aside={<AsideList title="Start your 14-day free trial" items={[
      "Your own clinic workspace in under 2 minutes",
      "Add doctors and timings, and see the live queue and WhatsApp inbox",
      "No card needed. We'll help you connect your WhatsApp number when you're ready",
    ]} />}>
      <h1 className="font-display text-[30px] font-bold tracking-[-0.01em]">Create your clinic account</h1>
      <p className="mt-2 text-[15px] text-ink-500">Already have one? <Link href="/login/" className="font-semibold text-pulse-700 hover:underline">Sign in</Link></p>

      <form onSubmit={submit} noValidate className="mt-8 grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <AuthField label="Your name" error={errors.name}>
            <input className={authInput} autoComplete="name" value={f.name} onChange={set("name")} aria-invalid={!!errors.name || undefined} />
          </AuthField>
          <AuthField label="Mobile number" error={errors.phone}>
            <input className={authInput} type="tel" inputMode="tel" autoComplete="tel" placeholder="98765 43210" value={f.phone} onChange={set("phone")} aria-invalid={!!errors.phone || undefined} />
          </AuthField>
        </div>
        <AuthField label="Work email" error={errors.email}>
          <input className={authInput} type="email" autoComplete="email" placeholder="you@yourclinic.in" value={f.email} onChange={set("email")} aria-invalid={!!errors.email || undefined} />
        </AuthField>
        <AuthField label="Password" error={errors.password}>
          <PasswordInput value={f.password} onChange={(v) => { setF({ ...f, password: v }); if (errors.password) drop("password"); }} invalid={!!errors.password} />
        </AuthField>
        {!errors.password && <StrengthMeter password={f.password} />}

        <div className="mt-2 grid gap-4 border-t border-ink-100 pt-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <AuthField label="Clinic or hospital name" error={errors.clinic}>
              <input className={authInput} autoComplete="organization" value={f.clinic} onChange={set("clinic")} aria-invalid={!!errors.clinic || undefined} />
            </AuthField>
          </div>
          <AuthField label="Type">
            <select className={authInput} value={f.type} onChange={set("type")}>
              {TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </AuthField>
          <AuthField label="City" error={errors.city}>
            <input className={authInput} autoComplete="address-level2" value={f.city} onChange={set("city")} aria-invalid={!!errors.city || undefined} />
          </AuthField>
        </div>

        <label className="mt-1 flex items-start gap-3 text-[14px] text-ink-700">
          <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[#14946f]" checked={agree} onChange={(e) => { setAgree(e.target.checked); if (errors.agree) drop("agree"); }} />
          <span>I agree to the <Link href="/terms/" className="font-medium text-pulse-700 underline-offset-2 hover:underline">Terms of service</Link> and <Link href="/privacy/" className="font-medium text-pulse-700 underline-offset-2 hover:underline">Privacy policy</Link>.</span>
        </label>
        {errors.agree && <p className="-mt-2 text-[13px] text-coral-600">{errors.agree}</p>}
        {errors.form && <p role="alert" className="rounded-xl bg-coral-100 px-4 py-3 text-[14px] text-coral-600">{errors.form}</p>}

        <button type="submit" disabled={busy} className="mt-2 flex h-12 items-center justify-center gap-2 rounded-xl bg-pulse-600 text-[15px] font-semibold text-white hover:bg-pulse-700 disabled:opacity-70">
          {busy && <Loader2 size={18} className="animate-spin" />}Create account
        </button>
      </form>
    </AuthLayout>
  );
}
