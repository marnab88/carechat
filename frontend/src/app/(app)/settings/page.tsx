"use client";

import { BadgeCheck, MessageCircle, Pencil, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Button, ErrorNote, Field, inputCls, Loading, Modal, PageHeader, Panel, Toast, useApi } from "@/components/ui";
import { api, auth } from "@/lib/api";
import type { Role, Settings } from "@/lib/types";
import { waLink } from "@/lib/site";
import { passwordProblem } from "@/lib/local";

export default function SettingsPage() {
  const { data, error, loading, reload, setData } = useApi<Settings>("/settings");
  const [clinic, setClinic] = useState<Settings["clinic"] | null>(null);
  const [policy, setPolicy] = useState<Record<string, unknown>>({});
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [kbEdit, setKbEdit] = useState<{ id?: number; question: string; answer: string } | null>(null);
  const [invite, setInvite] = useState<{ name: string; email: string; role: Role; password: string } | null>(null);
  const [formErr, setFormErr] = useState<string | null>(null);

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
      const u = auth.user();
      if (u?.tenant && u.tenant.name !== res.clinic.name) auth.setUser({ ...u, tenant: { ...u.tenant, name: res.clinic.name } });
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
            <div className="mt-4 rounded-xl bg-amber-led/15 px-4 py-4 text-[14px] text-[#6b4100]">
              <p>{data.whatsapp.display_number ? `${data.whatsapp.display_number} isn't connected yet.` : "No WhatsApp number connected yet."} Our team connects it through Meta&apos;s official sign-up with you on a short call.</p>
              <a href={waLink(`Hi CareChat team, please help me connect WhatsApp for ${clinic.name}${data.whatsapp.display_number ? ` (${data.whatsapp.display_number})` : ""}.`)} target="_blank" rel="noopener"
                className="mt-3 inline-flex h-10 items-center gap-2 rounded-xl bg-pulse-600 px-4 font-semibold text-white hover:bg-pulse-700"><MessageCircle size={16} />Request WhatsApp set-up</a>
            </div>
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
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-[18px] font-bold">What the assistant knows</h2>
              <p className="mt-1 text-[13px] text-ink-500">It answers patient questions only from these notes, your doctors and your timings.</p>
            </div>
            <Button size="sm" variant="soft" onClick={() => { setFormErr(null); setKbEdit({ question: "", answer: "" }); }}><Plus size={15} />Add question</Button>
          </div>
          <ul className="mt-4 divide-y divide-ink-100">
            {data.kb.map((k) => (
              <li key={k.id} className="grid gap-1 py-3 sm:grid-cols-[260px_1fr_auto] sm:items-start sm:gap-6">
                <p className="text-[14px] font-semibold">{k.question}</p>
                <p className="text-[14px] text-ink-700">{k.answer}</p>
                <span className="flex gap-1">
                  <Button size="sm" variant="ghost" aria-label={`Edit ${k.question}`} onClick={() => { setFormErr(null); setKbEdit({ id: k.id, question: k.question, answer: k.answer }); }}><Pencil size={14} /></Button>
                  <Button size="sm" variant="ghost" aria-label={`Delete ${k.question}`} className="text-coral-600" onClick={async () => { await api(`/settings/kb/${k.id}`, { method: "DELETE" }); setToast("Question removed"); reload(); }}><Trash2 size={14} /></Button>
                </span>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel className="p-6 xl:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-[18px] font-bold">Team</h2>
              <p className="mt-1 text-[13px] text-ink-500">Reception sees the queue and inbox; doctors see their own list; admins can change settings.</p>
            </div>
            <Button size="sm" variant="soft" onClick={() => { setFormErr(null); setInvite({ name: "", email: "", role: "reception", password: "" }); }}><Plus size={15} />Add team member</Button>
          </div>
          <ul className="mt-4 divide-y divide-ink-100">
            {data.staff.map((u) => (
              <li key={u.id} className="flex items-center justify-between py-3 text-[14px]">
                <span><span className="font-semibold">{u.name}</span> <span className="text-ink-500">· {u.email}</span></span>
                <span className="flex items-center gap-2">
                  <span className="rounded-full bg-ink-100/70 px-2.5 py-1 text-[12px] capitalize text-ink-700">{u.role}</span>
                  {u.role !== "owner" && (
                    <Button size="sm" variant="ghost" className="text-coral-600" aria-label={`Remove ${u.name}`}
                      onClick={async () => { if (!confirm(`Remove ${u.name}'s login?`)) return; await api(`/settings/staff/${u.id}`, { method: "DELETE" }); setToast(`${u.name} removed`); reload(); }}>
                      <Trash2 size={14} />
                    </Button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
      <Modal open={!!kbEdit} onClose={() => setKbEdit(null)} title={kbEdit?.id ? "Edit question" : "Add a question patients ask"} wide>
        {kbEdit && (
          <form className="grid gap-4" onSubmit={async (e) => {
            e.preventDefault();
            try { await api("/settings/kb", { method: "POST", body: kbEdit }); setKbEdit(null); setToast("Saved — the assistant will use this answer"); reload(); }
            catch (err) { setFormErr(err instanceof Error ? err.message : "Couldn't save."); }
          }}>
            <Field label="Question"><input className={inputCls} placeholder="e.g. Is there parking?" value={kbEdit.question} onChange={(e) => setKbEdit({ ...kbEdit, question: e.target.value })} /></Field>
            <Field label="Answer"><textarea className={`${inputCls} h-28 py-2.5`} placeholder="e.g. Yes, free parking for 6 cars behind the clinic." value={kbEdit.answer} onChange={(e) => setKbEdit({ ...kbEdit, answer: e.target.value })} /></Field>
            {formErr && <p className="text-[13px] text-coral-600">{formErr}</p>}
            <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setKbEdit(null)}>Cancel</Button><Button type="submit" variant="go">Save</Button></div>
          </form>
        )}
      </Modal>
      <Modal open={!!invite} onClose={() => setInvite(null)} title="Add a team member">
        {invite && (
          <form className="grid gap-4" onSubmit={async (e) => {
            e.preventDefault();
            if (invite.name.trim().length < 2) return setFormErr("Enter their name.");
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(invite.email.trim())) return setFormErr("Enter a valid email.");
            const p = passwordProblem(invite.password); if (p) return setFormErr(`Temporary password: ${p}`);
            try { await api("/settings/staff", { method: "POST", body: invite }); setToast(`${invite.name} can now sign in with ${invite.email}`); setInvite(null); reload(); }
            catch (err) { setFormErr(err instanceof Error ? err.message : "Couldn't add."); }
          }}>
            <Field label="Name"><input className={inputCls} value={invite.name} onChange={(e) => setInvite({ ...invite, name: e.target.value })} /></Field>
            <Field label="Email"><input className={inputCls} type="email" value={invite.email} onChange={(e) => setInvite({ ...invite, email: e.target.value })} /></Field>
            <Field label="Role">
              <select className={inputCls} value={invite.role} onChange={(e) => setInvite({ ...invite, role: e.target.value as Role })}>
                <option value="reception">Reception</option><option value="doctor">Doctor</option><option value="admin">Admin</option><option value="accounts">Accounts</option>
              </select>
            </Field>
            <Field label="Temporary password" hint="Share it with them; they can change it from My account."><input className={inputCls} value={invite.password} onChange={(e) => setInvite({ ...invite, password: e.target.value })} /></Field>
            {formErr && <p className="text-[13px] text-coral-600">{formErr}</p>}
            <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setInvite(null)}>Cancel</Button><Button type="submit" variant="go">Add team member</Button></div>
          </form>
        )}
      </Modal>
      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}
