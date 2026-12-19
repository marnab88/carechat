"use client";

import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AsideList, authInput, AuthField, AuthLayout } from "@/components/AuthLayout";
import { ApiError, forgotPassword, HAS_API } from "@/lib/api";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError("Enter the email you signed up with.");
    setBusy(true);
    setError(null);
    try {
      const { demoCode } = await forgotPassword(email.trim());
      if (!HAS_API && !demoCode) {
        setError("We couldn't find an account with this email on this device. Check the spelling, or create a new account.");
        setBusy(false);
        return;
      }
      try { if (demoCode) sessionStorage.setItem("carechat_reset_code", demoCode); } catch { /* ignore */ }
      router.push(`/reset-password/?email=${encodeURIComponent(email.trim())}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't start the reset. Try again.");
      setBusy(false);
    }
  }

  return (
    <AuthLayout aside={<AsideList title="Locked out? It happens." items={["We'll send a 6-digit code to your email", "Enter it with your new password", "The code works for 15 minutes"]} />}>
      <h1 className="font-display text-[30px] font-bold tracking-[-0.01em]">Reset your password</h1>
      <p className="mt-2 text-[15px] text-ink-500">Enter your account email and we&apos;ll send you a code to set a new password.</p>
      <form onSubmit={submit} noValidate className="mt-8 grid gap-5">
        <AuthField label="Email">
          <input className={authInput} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </AuthField>
        {error && <p role="alert" className="rounded-xl bg-coral-100 px-4 py-3 text-[14px] text-coral-600">{error}</p>}
        <button type="submit" disabled={busy} className="flex h-12 items-center justify-center gap-2 rounded-xl bg-ink-900 text-[15px] font-semibold text-white hover:bg-ink-800 disabled:opacity-70">
          {busy && <Loader2 size={18} className="animate-spin" />}Send reset code
        </button>
      </form>
      <p className="mt-8 text-[14px] text-ink-500">Remembered it? <Link href="/login/" className="font-semibold text-pulse-700 hover:underline">Back to sign in</Link></p>
    </AuthLayout>
  );
}
