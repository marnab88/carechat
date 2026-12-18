"use client";

import { BadgeCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { Button, ErrorNote, Field, inputCls, Loading, PageHeader, Panel, Toast, useApi } from "@/components/ui";
import { api } from "@/lib/api";
import type { Settings } from "@/lib/types";

export default function SettingsPage() {
  const { data, error, loading, reload, setData } = useApi<Settings>("/settings");
  const [clinic, setClinic] = useState<Settings["clinic"] | null>(null);
  const [policy, setPolicy] = useState<Record<string, unknown>>({});
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (data) {
      setClinic(data.clinic);
      setPolicy(data.settings);
    }
  }, [data]);

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorNote message={error} onRetry={reload} />;
  if (!data || !clinic) return null;

  async function save() {
    setBusy(true);
    try {
      const res = await api<Settings>("/settings", {
        method: "PUT",
        body: {
          clinic: { name: clinic!.name, phone: clinic!.phone, email: clinic!.email, address: clinic!.address, maps_url: clinic!.maps_url },
          settings: {
            advance_fee_enabled: !!policy.advance_fee_enabled, advance_fee_amount: Number(policy.advance_fee_amount),
            reminder_hours_before: Number(policy.reminder_hours_before), ai_persona_name: String(policy.ai_persona_name),
            cancel_cutoff_minutes: Number(policy.cancel_cutoff_minutes), near_turn_patients_ahead: Number(policy.near_turn_patients_ahead),
          },
        },
      });
      setData(res);
      setToast("Settings saved");
    } catch (e) {
      setToast(e instanceof Error ? e.message : "Couldn't save settings");
    } finally {
      setBusy(false);
    }
  }

  const num = (k: string) => ({
    className: inputCls, inputMode: "numeric" as const, value: String(policy[k] ?? ""),
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setPolicy({ ...policy, [k]: e.target.value.replace(/\D/g, "") }),
  });

  return (
    <>
      <PageHeader title="Clinic settings" actions={<Button variant="go" busy={busy} onClick={save}>Save changes</Button>} />
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel className="p-6">
          <h2 className="font-display text-[18px] font-bold">Clinic details</h2>
          <p className="mt-1 text-[13px] text-ink-500">Patients see these in booking confirmations.</p>
          <div className="mt-5 grid gap-4">
            <Field label="Clinic name"><input className={inputCls} value={clinic.name} onChange={(e) => setClinic({ ...clinic, name: e.target.value })} /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Phone"><input className={inputCls} value={clinic.phone ?? ""} onChange={(e) => setClinic({ ...clinic, phone: e.target.value })} /></Field>
              <Field label="Email"><input className={inputCls} value={clinic.email ?? ""} onChange={(e) => setClinic({ ...clinic, email: e.target.value })} /></Field>
            </div>
            <Field label="Address"><textarea className={`${inputCls} h-20 py-2.5`} value={clinic.address ?? ""} onChange={(e) => setClinic({ ...clinic, address: e.target.value })} /></Field>
            <Field label="Google Maps link"><input className={inputCls} value={clinic.maps_url ?? ""} onChange={(e) => setClinic({ ...clinic, maps_url: e.target.value })} /></Field>
          </div>
        </Panel>

        <Panel className="p-6">
          <h2 className="font-display text-[18px] font-bold">WhatsApp number</h2>
          {data.whatsapp.connected ? (
            <p className="mt-4 flex items-center gap-3 rounded-xl bg-pulse-100/60 px-4 py-3 text-[14px] text-pulse-700">
              <BadgeCheck size={20} />Connected · {data.whatsapp.display_number}
            </p>
          ) : (
            <p className="mt-4 rounded-xl bg-amber-led/15 px-4 py-3 text-[14px] text-[#7a4a00]">Not connected yet. Use Meta sign-up to connect your clinic&apos;s number.</p>
          )}

          <h2 className="mt-8 font-display text-[18px] font-bold">Booking rules</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Assistant's name" hint="How it introduces itself to patients"><input className={inputCls} value={String(policy.ai_persona_name ?? "")} onChange={(e) => setPolicy({ ...policy, ai_persona_name: e.target.value })} /></Field>
            <Field label="First reminder (hours before)"><input {...num("reminder_hours_before")} /></Field>
            <Field label="Stop changes (minutes before)" hint="Later changes go to reception"><input {...num("cancel_cutoff_minutes")} /></Field>
            <Field label="'Reach now' alert" hint="When this many patients are ahead"><input {...num("near_turn_patients_ahead")} /></Field>
          </div>
          <label className="mt-5 flex items-center gap-3 text-[14px]">
            <input type="checkbox" className="h-5 w-5 accent-[#14946f]" checked={!!policy.advance_fee_enabled} onChange={(e) => setPolicy({ ...policy, advance_fee_enabled: e.target.checked })} />
            Ask for the consultation fee by UPI when booking on WhatsApp
          </label>
        </Panel>

        <Panel className="p-6 xl:col-span-2">
          <h2 className="font-display text-[18px] font-bold">What the assistant knows</h2>
          <p className="mt-1 text-[13px] text-ink-500">It answers patient questions only from these notes, your doctors and your timings.</p>
          <ul className="mt-4 divide-y divide-ink-100">
            {data.kb.map((k) => (
              <li key={k.id} className="grid gap-1 py-3 sm:grid-cols-[260px_1fr] sm:gap-6">
                <p className="text-[14px] font-semibold">{k.question}</p>
                <p className="text-[14px] text-ink-700">{k.answer}</p>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel className="p-6 xl:col-span-2">
          <h2 className="font-display text-[18px] font-bold">Team</h2>
          <ul className="mt-4 divide-y divide-ink-100">
            {data.staff.map((u) => (
              <li key={u.id} className="flex items-center justify-between py-3 text-[14px]">
                <span><span className="font-semibold">{u.name}</span> <span className="text-ink-500">· {u.email}</span></span>
                <span className="rounded-full bg-ink-100/70 px-2.5 py-1 text-[12px] capitalize text-ink-700">{u.role}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}
