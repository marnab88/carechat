"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { PasswordInput, StrengthMeter } from "@/components/AuthLayout";
import { Button, Field, inputCls, Modal, PageHeader, Panel, Toast } from "@/components/ui";
import { ApiError, auth, changePassword, deleteAccount, logout, updateProfile } from "@/lib/api";
import { passwordProblem } from "@/lib/local";
import type { User } from "@/lib/types";

export default function AccountPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState({ name: "", email: "", phone: "" });
  const [pw, setPw] = useState({ current: "", next: "" });
  const [busy, setBusy] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<string | null>(null);
  const [del, setDel] = useState({ open: false, password: "", error: "" });
  const [isDemo, setIsDemo] = useState(false);

  useEffect(() => {
    const u = auth.user();
    if (!u) return;
    setUser(u);
    setIsDemo(auth.isDemo());
    setProfile({ name: u.name, email: u.email, phone: u.phone ?? "" });
  }, []);

  if (!user) return null;
  const trialEnds = user.tenant?.trial_ends_at ? new Date(user.tenant.trial_ends_at) : null;
  const daysLeft = trialEnds ? Math.max(0, Math.ceil((trialEnds.getTime() - Date.now()) / 864e5)) : null;

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (profile.name.trim().length < 2) er.name = "Enter your name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email.trim())) er.email = "Enter a valid email.";
    if (profile.phone && profile.phone.replace(/\D/g, "").length < 10) er.phone = "Enter a 10-digit mobile number.";
    setErrors(er);
    if (Object.keys(er).length) return;
    setBusy("profile");
    try {
      const u = await updateProfile({ name: profile.name, email: profile.email, phone: profile.phone.replace(/\D/g, "").slice(-10) || null });
      setUser(u);
      setToast("Profile saved");
    } catch (err) {
      const a = err instanceof ApiError ? err : null;
      setErrors(a?.errors ? Object.fromEntries(Object.entries(a.errors).map(([k, v]) => [k, v[0]])) : { profile: a?.message ?? "Couldn't save." });
      if (a && !a.errors) setErrors({ profile: a.message });
    } finally {
      setBusy(null);
    }
  }

  async function savePassword(e: React.FormEvent) {
    e.preventDefault();
    const p = passwordProblem(pw.next);
    if (!pw.current) return setErrors({ current: "Enter your current password." });
    if (p) return setErrors({ next: p });
    setErrors({});
    setBusy("pw");
    try {
      await changePassword(pw.current, pw.next);
      setPw({ current: "", next: "" });
      setToast("Password changed");
    } catch (err) {
      const a = err instanceof ApiError ? err : null;
      setErrors(a?.field("current") ? { current: a.field("current")! } : { pw: a?.message ?? "Couldn't change the password." });
    } finally {
      setBusy(null);
    }
  }

  async function confirmDelete() {
    setBusy("del");
    try {
      await deleteAccount(del.password);
      router.replace("/");
    } catch (err) {
      setDel({ ...del, error: err instanceof ApiError ? err.message : "Couldn't delete the account." });
      setBusy(null);
    }
  }

  return (
    <>
      <PageHeader title="My account" subtitle={`${user.tenant?.name ?? ""} · signed in as ${user.email}`}
        actions={<Button variant="soft" onClick={async () => { await logout(); router.replace("/login/"); }}>Sign out</Button>} />

      {isDemo && (
        <p className="mb-6 rounded-xl bg-amber-led/15 px-4 py-3 text-[14px] text-[#6b4100]">
          This is the shared demo account, so these details can&apos;t be changed. <a href="/signup/" className="font-semibold underline">Create your own clinic account</a> to manage a real profile.
        </p>
      )}

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel className="p-6">
          <h2 className="font-display text-[18px] font-bold">Profile</h2>
          <form onSubmit={saveProfile} noValidate className="mt-5 grid gap-4">
            <Field label="Full name"><input className={inputCls} value={profile.name} disabled={isDemo} onChange={(e) => setProfile({ ...profile, name: e.target.value })} /></Field>
            {errors.name && <p className="-mt-2 text-[13px] text-coral-600">{errors.name}</p>}
            <Field label="Email"><input className={inputCls} type="email" value={profile.email} disabled={isDemo} onChange={(e) => setProfile({ ...profile, email: e.target.value })} /></Field>
            {errors.email && <p className="-mt-2 text-[13px] text-coral-600">{errors.email}</p>}
            <Field label="Mobile number"><input className={inputCls} type="tel" value={profile.phone} disabled={isDemo} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} /></Field>
            {errors.phone && <p className="-mt-2 text-[13px] text-coral-600">{errors.phone}</p>}
            <div className="flex items-center justify-between gap-3 text-[13px] text-ink-500">
              <span className="capitalize">Role: {user.role}</span>
              <Button type="submit" variant="go" busy={busy === "profile"} disabled={isDemo}>Save profile</Button>
            </div>
            {errors.profile && <p className="text-[13px] text-coral-600">{errors.profile}</p>}
          </form>
        </Panel>

        <Panel className="p-6">
          <h2 className="font-display text-[18px] font-bold">Password</h2>
          <form onSubmit={savePassword} noValidate className="mt-5 grid gap-4">
            <label className="grid gap-1.5"><span className="text-[13px] font-medium text-ink-800">Current password</span>
              <PasswordInput autoComplete="current-password" value={pw.current} onChange={(v) => setPw({ ...pw, current: v })} invalid={!!errors.current} />
            </label>
            {errors.current && <p className="-mt-2 text-[13px] text-coral-600">{errors.current}</p>}
            <label className="grid gap-1.5"><span className="text-[13px] font-medium text-ink-800">New password</span>
              <PasswordInput value={pw.next} onChange={(v) => setPw({ ...pw, next: v })} invalid={!!errors.next} />
            </label>
            {errors.next ? <p className="-mt-2 text-[13px] text-coral-600">{errors.next}</p> : <StrengthMeter password={pw.next} />}
            {errors.pw && <p className="text-[13px] text-coral-600">{errors.pw}</p>}
            <div className="flex justify-end"><Button type="submit" busy={busy === "pw"} disabled={isDemo}>Change password</Button></div>
          </form>
        </Panel>

        <Panel className="p-6">
          <h2 className="font-display text-[18px] font-bold">Plan</h2>
          <dl className="mt-4 grid grid-cols-2 gap-4 text-[14px]">
            <div><dt className="text-ink-500">Current plan</dt><dd className="mt-1 font-semibold capitalize">{user.tenant?.plan === "trial" ? "Free trial" : user.tenant?.plan}</dd></div>
            <div><dt className="text-ink-500">{daysLeft !== null ? "Trial ends" : "Billing"}</dt><dd className="mt-1 font-semibold">{trialEnds ? `${trialEnds.toLocaleDateString("en-IN", { day: "numeric", month: "short" })} (${daysLeft} days left)` : "Monthly"}</dd></div>
          </dl>
          <a href={`https://wa.me/917978742766?text=${encodeURIComponent(`Hi CareChat team, I'd like to choose a plan for ${user.tenant?.name ?? "my clinic"}.`)}`} target="_blank" rel="noopener"
            className="mt-5 inline-flex h-11 items-center rounded-xl bg-ink-900 px-4 text-[14px] font-semibold text-white hover:bg-ink-800">Choose a plan</a>
        </Panel>

        <Panel className="border-coral-100 p-6">
          <h2 className="font-display text-[18px] font-bold text-coral-600">Delete account</h2>
          <p className="mt-2 text-[14px] text-ink-700">
            {user.role === "owner" ? "Deletes your clinic, its doctors, patients and chats, and every staff login. This can't be undone." : "Removes your login from this clinic. The clinic's data stays."}
          </p>
          <Button variant="danger" className="mt-5" disabled={isDemo} onClick={() => setDel({ open: true, password: "", error: "" })}>Delete account</Button>
        </Panel>
      </div>

      <Modal open={del.open} onClose={() => setDel({ ...del, open: false })} title="Delete your account?">
        <p className="text-[14px] text-ink-700">Enter your password to confirm. {user.role === "owner" && <strong>All of {user.tenant?.name}&apos;s data will be deleted.</strong>}</p>
        <div className="mt-4"><PasswordInput autoComplete="current-password" value={del.password} onChange={(v) => setDel({ ...del, password: v, error: "" })} /></div>
        {del.error && <p className="mt-2 text-[13px] text-coral-600">{del.error}</p>}
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setDel({ ...del, open: false })}>Keep my account</Button>
          <Button variant="danger" busy={busy === "del"} disabled={!del.password} onClick={confirmDelete}>Delete permanently</Button>
        </div>
      </Modal>
      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}
