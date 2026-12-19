"use client";

import { Eye, EyeOff, Loader2, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import { LiveDesk } from "@/components/login/LiveDesk";
import { Pia } from "@/components/site/Pia";
import { Logo } from "@/components/Logo";
import { ApiError, auth, login, openDemo } from "@/lib/api";

const input =
  "h-12 w-full rounded-lg border border-[#cfdcd8] bg-white px-3.5 text-[15px] text-ink-900 outline-none transition placeholder:text-[#9db2ae] hover:border-[#b6c9c4] focus:border-[#0f6b50] focus:ring-[3px] focus:ring-[#f4b740]/30";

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
    <main className="flex min-h-dvh flex-col bg-white lg:grid lg:grid-cols-[1.3fr_1fr]">
      {/* Story panel */}
      <section className="relative overflow-hidden bg-[#0f3d3a] px-6 pb-12 pt-6 text-[#f3ede1] sm:px-10 lg:px-14 lg:pt-8">
        <div className="relative flex items-center justify-between">
          <Link href="/" aria-label="CareChat home"><Logo size="lg" tone="light" /></Link>
          <Link href="/" className="hidden text-[14px] font-medium text-[#f3ede1]/80 underline-offset-4 hover:text-white hover:underline sm:block">Back to website</Link>
        </div>

        <div className="relative mt-12 max-w-[36rem] lg:mt-16">
          <h1 className="font-serif text-[40px] font-semibold leading-[1.05] tracking-[-0.015em] sm:text-[54px]">
            The front desk your patients already have open.
          </h1>
          <p className="mt-5 max-w-[31rem] text-[17px] leading-relaxed text-[#f3ede1]/75">
            Patients book, check their token and pay on WhatsApp, in Hindi, Odia or English.
            Your reception sees every booking and every queue move as it happens.
          </p>
        </div>

        <div className="relative mt-10 lg:mt-12">
          <LiveDesk />
        </div>

        <dl className="relative mt-12 grid max-w-2xl grid-cols-3 divide-x divide-[#f3ede1]/15 border-y border-[#f3ede1]/15 lg:mt-14">
          {[
            ["24×7", "replies in under 5 seconds"],
            ["10+", "Indian languages"],
            ["1 day", "from sign-up to live"],
          ].map(([n, t]) => (
            <div key={n} className="px-4 py-4 first:pl-0">
              <dt className="font-serif text-[28px] font-semibold leading-none text-[#f4b740]">{n}</dt>
              <dd className="mt-1.5 text-[13px] leading-snug text-[#f3ede1]/70">{t}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Sign-in */}
      <section className="order-first flex items-center justify-center px-6 py-12 sm:px-10 lg:order-none">
        <div className="w-full max-w-[400px]">
          <h2 className="font-serif text-[34px] font-semibold tracking-[-0.01em] text-ink-900">Welcome back</h2>
          <p className="mt-1.5 text-[15px] text-ink-700">
            Sign in to your clinic. New here?{" "}
            <Link href="/signup/" className="font-semibold text-ink-900 underline decoration-[#f4b740] decoration-2 underline-offset-4">Create a free account</Link>
          </p>

          <form className="mt-8 grid gap-5" onSubmit={(e) => submit(e)} noValidate>
            <div className="grid gap-1.5">
              <label htmlFor="li-email" className="text-[14px] font-semibold text-ink-900">Work email</label>
              <input id="li-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder="you@yourclinic.in" className={input} />
            </div>

            <div className="grid gap-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="li-password" className="text-[14px] font-semibold text-ink-900">Password</label>
                <Link href="/forgot-password/" className="text-[14px] text-ink-700 underline underline-offset-2 hover:text-ink-900">Forgot password?</Link>
              </div>
              <div className="relative">
                <input id="li-password" type={show ? "text" : "password"} autoComplete="current-password" value={password}
                  onChange={(e) => setPassword(e.target.value)} className={`${input} pr-12`} />
                <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"}
                  className="absolute right-1.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-md text-ink-500 hover:bg-paper hover:text-ink-900">
                  {show ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {error && (
              <p role="alert" className="rounded-lg border border-coral-600/30 bg-coral-100 px-4 py-3 text-[14px] text-coral-600">{error}</p>
            )}

            <button type="submit" disabled={busy !== null}
              className="mt-1 flex h-12 items-center justify-center gap-2 rounded-lg bg-[#0f6b50] text-[15px] font-semibold text-white shadow-[0_2px_0_#0a4a38] transition hover:bg-[#0c5a44] active:translate-y-px disabled:opacity-70">
              {busy === "form" && <Loader2 size={18} className="animate-spin" />}
              {busy === "form" ? "Signing in…" : "Sign in"}
            </button>
          </form>

          <div className="mt-8 border-t border-[#e3ebe8] pt-7">
            <p className="text-[14px] text-ink-700">Just looking around?</p>
            <button type="button" onClick={() => submit(undefined, true)} disabled={busy !== null}
              className="mt-3 flex w-full items-center gap-4 rounded-lg border border-[#cfdcd8] bg-[#fbf8f1] p-3.5 text-left transition hover:border-[#0f6b50] disabled:opacity-70">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-md bg-[#0f3d3a] font-serif text-[22px] font-semibold text-[#f4b740] tabular">
                {busy === "demo" ? <Loader2 size={18} className="animate-spin" /> : "14"}
              </span>
              <span>
                <span className="block text-[15px] font-semibold text-ink-900">Open the demo clinic</span>
                <span className="block text-[13px] text-ink-500">Sunrise Multispeciality, 5 doctors, sample chats</span>
              </span>
            </button>
          </div>

          <p className="mt-8 flex items-start gap-2 text-[13px] leading-relaxed text-ink-500">
            <ShieldCheck size={16} className="mt-0.5 shrink-0 text-[#0f6b50]" aria-hidden />
            Patient data is stored in India, encrypted, and only visible to your clinic&apos;s team.
          </p>
        </div>
      </section>
      <Pia />
    </main>
  );
}
