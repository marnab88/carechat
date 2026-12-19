"use client";

import { CheckCircle2, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AsideList, authInput, AuthField, AuthLayout, PasswordInput, StrengthMeter } from "@/components/AuthLayout";
import { ApiError, forgotPassword, login, resetPassword } from "@/lib/api";
import { passwordProblem } from "@/lib/local";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [pw, setPw] = useState("");
  const [shownCode, setShownCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [fromLink, setFromLink] = useState(false);

  useEffect(() => {
    const e = new URLSearchParams(window.location.search).get("email") ?? "";
    setEmail(e);
    setFromLink(!!e);
    try { setShownCode(sessionStorage.getItem("carechat_reset_code")); } catch { /* ignore */ }
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!/^\d{6}$/.test(code.trim())) return setError("Enter the 6-digit code.");
    const p = passwordProblem(pw);
    if (p) return setError(p);
    setBusy(true);
    try {
      await resetPassword(email, code, pw);
      try { sessionStorage.removeItem("carechat_reset_code"); } catch { /* ignore */ }
      setDone(true);
      await login(email, pw).catch(() => undefined);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't reset the password.");
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    setError(null);
    try {
      const { demoCode } = await forgotPassword(email);
      if (demoCode) { setShownCode(demoCode); try { sessionStorage.setItem("carechat_reset_code", demoCode); } catch { /* ignore */ } }
      setInfo("A new code has been sent.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't send a new code.");
    }
  }

  if (done) {
    return (
      <AuthLayout aside={<AsideList title="Password updated" items={["Use your new password next time you sign in"]} />}>
        <CheckCircle2 className="text-pulse-600" size={40} />
        <h1 className="mt-4 font-display text-[30px] font-bold">Your password has been changed</h1>
        <p className="mt-2 text-[15px] text-ink-500">You&apos;re signed in with the new password.</p>
        <button onClick={() => router.push("/dashboard/")} className="mt-8 h-12 w-full rounded-xl bg-pulse-600 text-[15px] font-semibold text-white hover:bg-pulse-700">Go to my dashboard</button>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout aside={<AsideList title="Almost there" items={["Check your email for the 6-digit code", "Choose a new password with at least 8 characters and a number"]} />}>
      <h1 className="font-display text-[30px] font-bold tracking-[-0.01em]">Enter your code</h1>
      <p className="mt-2 text-[15px] text-ink-500">{email ? <>We sent a code to <span className="font-semibold text-ink-800">{email}</span>.</> : "Enter your email, the code and a new password."}</p>

      {shownCode && (
        <div className="mt-6 rounded-xl bg-amber-led/15 px-4 py-3 text-[14px] text-[#6b4100]">
          This preview has no email server yet, so here is your code: <span className="font-display text-[18px] font-bold tracking-[0.2em] text-ink-900">{shownCode}</span>
        </div>
      )}

      <form onSubmit={submit} noValidate className="mt-6 grid gap-4">
        {!fromLink && (
          <AuthField label="Email"><input className={authInput} type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></AuthField>
        )}
        <AuthField label="6-digit code" right={<button type="button" onClick={resend} className="text-[13px] font-normal text-pulse-700 hover:underline">Send a new code</button>}>
          <input className={`${authInput} font-display text-[20px] tracking-[0.3em]`} inputMode="numeric" autoComplete="one-time-code" maxLength={6}
            value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} />
        </AuthField>
        <AuthField label="New password"><PasswordInput value={pw} onChange={setPw} /></AuthField>
        <StrengthMeter password={pw} />
        {info && !error && <p className="text-[14px] text-pulse-700">{info}</p>}
        {error && <p role="alert" className="rounded-xl bg-coral-100 px-4 py-3 text-[14px] text-coral-600">{error}</p>}
        <button type="submit" disabled={busy} className="mt-1 flex h-12 items-center justify-center gap-2 rounded-xl bg-ink-900 text-[15px] font-semibold text-white hover:bg-ink-800 disabled:opacity-70">
          {busy && <Loader2 size={18} className="animate-spin" />}Set new password
        </button>
      </form>
      <p className="mt-8 text-[14px] text-ink-500"><Link href="/login/" className="font-semibold text-pulse-700 hover:underline">Back to sign in</Link></p>
    </AuthLayout>
  );
}
