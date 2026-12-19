"use client";

import { Eye, EyeOff, Loader2, Lock, Mail, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import { LiveDesk } from "@/components/login/LiveDesk";
import { Pia } from "@/components/site/Pia";
import { Logo } from "@/components/Logo";
import { ApiError, auth, login, openDemo } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState<"form" | "demo" | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("demo") === "1") {
      submit(undefined, true);
      return;
    }
    const u = auth.user();
    if (auth.token() && u) router.replace(u.tenant?.onboarded === false ? "/onboarding/" : "/dashboard/");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  async function submit(e?: React.FormEvent, demo = false) {
    e?.preventDefault();
    setError(null);
    if (demo) {
      openDemo();
      router.push("/dashboard/");
      return;
    }
    const creds = { email, password };
    if (!creds.email || !creds.password) {
      setError("Enter your email and password to sign in.");
      return;
    }
    setBusy(demo ? "demo" : "form");
    try {
      const user = await login(creds.email, creds.password);
      router.push(user.tenant?.onboarded === false ? "/onboarding/" : "/dashboard/");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Sign-in failed. Please try again.");
      setBusy(null);
    }
  }

  return (
    <main className="flex min-h-dvh flex-col bg-paper lg:grid lg:grid-cols-[1.35fr_1fr]">
      {/* Story panel */}
      <section className="relative overflow-hidden bg-ink-900 px-6 pb-14 pt-8 text-white sm:px-10 lg:px-14 lg:pt-10">
        <div aria-hidden className="pointer-events-none absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(31,181,143,0.22),transparent_65%)]" />
        <div aria-hidden className="pointer-events-none absolute -bottom-52 left-10 h-[460px] w-[460px] rounded-full bg-[radial-gradient(circle,rgba(255,157,28,0.12),transparent_65%)]" />

        <div className="relative flex items-center justify-between">
          <Link href="/" aria-label="CareChat home"><Logo tone="light" /></Link>
          <Link href="/" className="hidden text-[13px] text-ink-300 hover:text-white sm:block">Back to the website</Link>
        </div>

        <div className="relative mt-14 max-w-[34rem] lg:mt-20">
          <h1 className="font-display text-[42px] font-bold leading-[1.02] tracking-[-0.02em] sm:text-[56px]">
            The front desk your patients already have open.
          </h1>
          <p className="mt-5 max-w-[30rem] text-[17px] leading-relaxed text-ink-100/80">
            Patients book, check their token and pay on WhatsApp — in Hindi, Odia, English or a voice note.
            Your reception sees every booking and every queue move as it happens.
          </p>
        </div>

        <div className="relative mt-12 lg:mt-14">
          <LiveDesk />
        </div>

        <ul className="relative mt-16 grid max-w-xl grid-cols-1 gap-x-8 gap-y-3 text-[14px] text-ink-100/80 sm:grid-cols-3 lg:mt-20">
          <li><span className="block font-display text-[22px] font-semibold text-white">24×7</span>replies in under 5 seconds</li>
          <li><span className="block font-display text-[22px] font-semibold text-white">10+</span>Indian languages understood</li>
          <li><span className="block font-display text-[22px] font-semibold text-white">1 day</span>from sign-up to live</li>
        </ul>
      </section>

      {/* Sign-in */}
      <section className="order-first flex items-center justify-center px-6 py-12 sm:px-10 lg:order-none">
        <div className="w-full max-w-[400px]">
          <h2 className="font-display text-[30px] font-bold tracking-[-0.01em] text-ink-900">Sign in to your clinic</h2>
          <p className="mt-2 text-[15px] text-ink-500">
            New to CareChat? <Link href="/signup/" className="font-semibold text-pulse-700 hover:underline">Create a free account</Link>
          </p>

          <form className="mt-9 grid gap-5" onSubmit={(e) => submit(e)} noValidate>
            <label className="grid gap-2">
              <span className="text-[14px] font-medium text-ink-800">Work email</span>
              <span className="relative">
                <Mail size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-500" aria-hidden />
                <input
                  type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@yourclinic.in"
                  className="h-12 w-full rounded-xl border border-ink-100 bg-white pl-11 pr-4 text-[15px] text-ink-900 shadow-[0_1px_0_rgba(12,42,49,0.04)] outline-none transition focus:border-pulse-500 focus:ring-4 focus:ring-pulse-100"
                />
              </span>
            </label>

            <label className="grid gap-2">
              <span className="flex items-center justify-between text-[14px] font-medium text-ink-800">
                Password
                <Link href="/forgot-password/" className="font-normal text-pulse-700 hover:underline">Forgot password?</Link>
              </span>
              <span className="relative">
                <Lock size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-500" aria-hidden />
                <input
                  type={show ? "text" : "password"} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)}
                  className="h-12 w-full rounded-xl border border-ink-100 bg-white pl-11 pr-12 text-[15px] text-ink-900 outline-none transition focus:border-pulse-500 focus:ring-4 focus:ring-pulse-100"
                />
                <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"}
                  className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-ink-500 hover:bg-ink-100/60">
                  {show ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </span>
            </label>

            {error && (
              <p role="alert" className="rounded-xl bg-coral-100 px-4 py-3 text-[14px] text-coral-600">{error}</p>
            )}

            <button type="submit" disabled={busy !== null}
              className="mt-1 flex h-12 items-center justify-center gap-2 rounded-xl bg-ink-900 text-[15px] font-semibold text-white transition hover:bg-ink-800 disabled:opacity-70">
              {busy === "form" && <Loader2 size={18} className="animate-spin" />}
              Sign in
            </button>
          </form>

          <div className="my-8 flex items-center gap-4 text-[13px] text-ink-500">
            <span className="h-px flex-1 bg-ink-100" />
            or
            <span className="h-px flex-1 bg-ink-100" />
          </div>

          <button type="button" onClick={() => submit(undefined, true)} disabled={busy !== null}
            className="group flex w-full items-center gap-4 rounded-2xl border border-ink-100 bg-white p-4 text-left transition hover:border-pulse-500 hover:shadow-[0_8px_30px_-12px_rgba(20,148,111,0.35)] disabled:opacity-70">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-amber-led/20 font-display text-[19px] font-extrabold text-[#b86b00] tabular">
              {busy === "demo" ? <Loader2 size={18} className="animate-spin" /> : "14"}
            </span>
            <span>
              <span className="block text-[15px] font-semibold text-ink-900">Open the demo clinic</span>
              <span className="block text-[13px] text-ink-500">Sunrise Multispeciality · 5 doctors, live queue, sample chats</span>
            </span>
          </button>

          <p className="mt-10 flex items-start gap-2 text-[13px] leading-relaxed text-ink-500">
            <ShieldCheck size={16} className="mt-0.5 shrink-0 text-pulse-600" aria-hidden />
            Patient data is stored in India, encrypted, and only visible to your clinic&apos;s team.
          </p>
        </div>
      </section>
      <Pia />
    </main>
  );
}
