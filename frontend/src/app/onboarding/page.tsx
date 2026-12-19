"use client";

import clsx from "clsx";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { authInput, AuthField, AuthLayout } from "@/components/AuthLayout";
import { blankDoctor, DoctorForm, doctorProblem } from "@/components/DoctorForm";
import { ApiError, auth, completeOnboarding } from "@/lib/api";
import type { DoctorInput } from "@/lib/demo";
import { local } from "@/lib/local";

const STEPS = ["Clinic details", "Doctors & timings", "Finish"];

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [clinic, setClinic] = useState({ name: "", type: "clinic", phone: "", whatsapp: "", address: "", city: "" });
  const [doctors, setDoctors] = useState<DoctorInput[]>([blankDoctor()]);
  const [samples, setSamples] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [userName, setUserName] = useState("");

  useEffect(() => {
    const u = auth.user();
    if (!auth.token() || !u?.tenant) { router.replace("/login/"); return; }
    if (u.tenant.onboarded) { router.replace("/dashboard/"); return; }
    setUserName(u.name.split(" ")[0]);
    const t = local.getTenant(u.tenant.id);
    setClinic((c) => ({ ...c, name: u.tenant!.name, type: u.tenant!.type, city: t?.city ?? u.tenant!.city ?? "", phone: t?.phone ?? u.phone ?? "", whatsapp: t?.whatsapp ?? u.phone ?? "" }));
  }, [router]);

  function next() {
    setError(null);
    if (step === 0) {
      if (clinic.name.trim().length < 2) return setError("Enter your clinic's name.");
      if (clinic.whatsapp.replace(/\D/g, "").length < 10) return setError("Enter the WhatsApp number patients will message (10 digits).");
    }
    if (step === 1) {
      for (const [i, d] of doctors.entries()) {
        const p = doctorProblem(d);
        if (p) return setError(doctors.length > 1 ? `Doctor ${i + 1}: ${p}` : p);
      }
    }
    setStep((s) => s + 1);
  }

  async function finish() {
    setBusy(true);
    setError(null);
    try {
      await completeOnboarding({
        clinic: { name: clinic.name.trim(), type: clinic.type, phone: clinic.phone || null, address: clinic.address || null, city: clinic.city },
        whatsapp: `+91 ${clinic.whatsapp.replace(/\D/g, "").slice(-10)}`,
        doctors: doctors.map((d) => ({ ...d, name: d.name.trim(), speciality: d.speciality.trim() || "General" })),
        samples,
      });
      router.push("/dashboard/");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Couldn't save your clinic. Try again.");
      setBusy(false);
    }
  }

  return (
    <AuthLayout wide pia={false} aside={
      <>
        <h2 className="font-display text-[34px] font-bold leading-[1.08] tracking-[-0.02em]">Set up {clinic.name || "your clinic"}</h2>
        <ol className="mt-10 grid gap-5">
          {STEPS.map((s, i) => (
            <li key={s} className="flex items-center gap-4">
              <span className={clsx("grid h-9 w-9 place-items-center rounded-xl font-display text-[15px] font-bold",
                i < step ? "bg-pulse-500 text-ink-950" : i === step ? "bg-amber-led text-ink-950" : "bg-ink-800 text-ink-300")}>{i + 1}</span>
              <span className={i === step ? "text-white" : "text-ink-300"}>{s}</span>
            </li>
          ))}
        </ol>
      </>
    }>
      <p className="text-[13px] font-medium text-pulse-700">Step {step + 1} of {STEPS.length}</p>

      {step === 0 && (
        <>
          <h1 className="mt-1 font-display text-[28px] font-bold">Welcome{userName ? `, ${userName}` : ""}! Tell us about your clinic</h1>
          <p className="mt-2 text-[15px] text-ink-500">Patients see these details in their booking confirmations.</p>
          <div className="mt-7 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2"><AuthField label="Clinic name"><input className={authInput} value={clinic.name} onChange={(e) => setClinic({ ...clinic, name: e.target.value })} /></AuthField></div>
            <AuthField label="WhatsApp number for patients" hint="The number patients will message to book">
              <input className={authInput} type="tel" inputMode="tel" placeholder="98765 43210" value={clinic.whatsapp} onChange={(e) => setClinic({ ...clinic, whatsapp: e.target.value })} />
            </AuthField>
            <AuthField label="Reception phone (optional)">
              <input className={authInput} type="tel" inputMode="tel" value={clinic.phone} onChange={(e) => setClinic({ ...clinic, phone: e.target.value })} />
            </AuthField>
            <div className="sm:col-span-2"><AuthField label="Address (optional)"><input className={authInput} placeholder="Building, street, area" value={clinic.address} onChange={(e) => setClinic({ ...clinic, address: e.target.value })} /></AuthField></div>
            <AuthField label="City"><input className={authInput} value={clinic.city} onChange={(e) => setClinic({ ...clinic, city: e.target.value })} /></AuthField>
          </div>
        </>
      )}

      {step === 1 && (
        <>
          <h1 className="mt-1 font-display text-[28px] font-bold">Add your doctors and timings</h1>
          <p className="mt-2 text-[15px] text-ink-500">The assistant will only offer patients times inside these sessions. You can change them later.</p>
          <div className="mt-7 grid gap-5">
            {doctors.map((d, i) => (
              <div key={i} className="rounded-2xl border border-ink-100 bg-white p-5">
                <div className="mb-4 flex items-center justify-between">
                  <p className="font-display text-[16px] font-bold">Doctor {i + 1}</p>
                  {doctors.length > 1 && (
                    <button type="button" onClick={() => setDoctors(doctors.filter((_, j) => j !== i))} className="flex items-center gap-1.5 text-[13px] text-coral-600 hover:underline">
                      <Trash2 size={14} />Remove
                    </button>
                  )}
                </div>
                <DoctorForm value={d} onChange={(v) => setDoctors(doctors.map((x, j) => (j === i ? v : x)))} />
              </div>
            ))}
            <button type="button" onClick={() => setDoctors([...doctors, blankDoctor()])}
              className="flex h-12 items-center justify-center gap-2 rounded-xl border border-dashed border-ink-300 text-[14px] font-semibold text-ink-700 hover:border-pulse-500 hover:text-pulse-700">
              <Plus size={17} />Add another doctor
            </button>
          </div>
        </>
      )}

      {step === 2 && (
        <>
          <h1 className="mt-1 font-display text-[28px] font-bold">You&apos;re all set</h1>
          <p className="mt-2 text-[15px] text-ink-500">
            {clinic.name} with {doctors.length} {doctors.length === 1 ? "doctor" : "doctors"}. Your 14-day free trial starts today.
          </p>
          <label className="mt-7 flex items-start gap-3 rounded-2xl border border-ink-100 bg-white p-5 text-[15px]">
            <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[#14946f]" checked={samples} onChange={(e) => setSamples(e.target.checked)} />
            <span>
              <span className="block font-semibold">Add sample patients and WhatsApp chats</span>
              <span className="mt-1 block text-[14px] text-ink-500">See a busy day with a live queue, bookings and patient chats for your own doctors. Leave it off to start with an empty clinic.</span>
            </span>
          </label>
          <div className="mt-5 rounded-2xl bg-amber-led/15 p-5 text-[14px] text-[#6b4100]">
            <p className="font-semibold">Next: connect your WhatsApp number</p>
            <p className="mt-1">Patients can book on WhatsApp once your number is connected through Meta&apos;s official sign-up. Our team does this with you on a short call — ask Pia or message us anytime.</p>
          </div>
        </>
      )}

      {error && <p role="alert" className="mt-5 rounded-xl bg-coral-100 px-4 py-3 text-[14px] text-coral-600">{error}</p>}

      <div className="mt-8 flex items-center justify-between gap-3">
        {step > 0 ? (
          <button type="button" onClick={() => { setError(null); setStep(step - 1); }} className="h-12 rounded-xl px-5 text-[15px] font-semibold text-ink-700 hover:bg-ink-100/60">Back</button>
        ) : <span />}
        {step < 2 ? (
          <button type="button" onClick={next} className="h-12 rounded-xl bg-ink-900 px-6 text-[15px] font-semibold text-white hover:bg-ink-800">Continue</button>
        ) : (
          <button type="button" onClick={finish} disabled={busy} className="flex h-12 items-center gap-2 rounded-xl bg-pulse-600 px-6 text-[15px] font-semibold text-white hover:bg-pulse-700 disabled:opacity-70">
            {busy && <Loader2 size={18} className="animate-spin" />}Open my dashboard
          </button>
        )}
      </div>
    </AuthLayout>
  );
}
