"use client";

import { CalendarX2 } from "lucide-react";
import { useState } from "react";
import { Button, ErrorNote, Field, fmtTime, inputCls, Loading, Modal, PageHeader, Panel, rupees, Toast, todayISO, useApi } from "@/components/ui";
import { api } from "@/lib/api";
import type { Doctor } from "@/lib/types";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function DoctorsPage() {
  const { data, error, loading, reload } = useApi<Doctor[]>("/doctors");
  const [leaveFor, setLeaveFor] = useState<Doctor | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorNote message={error} onRetry={reload} />;

  return (
    <>
      <PageHeader title="Doctors & timings" subtitle="The assistant only offers times from these schedules." />
      <div className="grid gap-5 lg:grid-cols-2">
        {data?.map((d) => {
          const byDay = DAYS.map((_, w) => d.sessions?.filter((s) => s.weekday === w) ?? []);
          return (
            <Panel key={d.id} className="p-6">
              <div className="flex items-start gap-4">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl font-display text-[16px] font-bold text-white" style={{ background: d.color ?? "#3f727c" }}>
                  {d.name.replace("Dr. ", "").split(" ").map((w) => w[0]).slice(0, 2).join("")}
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-[19px] font-bold">{d.name}</h2>
                  <p className="text-[13px] text-ink-500">{d.speciality} · {d.department?.name}</p>
                </div>
                <Button size="sm" variant="ghost" onClick={() => setLeaveFor(d)}><CalendarX2 size={15} />Mark leave</Button>
              </div>
              <dl className="mt-5 grid grid-cols-3 gap-3 text-[13px]">
                <div><dt className="text-ink-500">Consultation</dt><dd className="font-semibold tabular">{rupees(d.fee)}</dd></div>
                <div><dt className="text-ink-500">Follow-up</dt><dd className="font-semibold tabular">{rupees(d.followup_fee ?? 0)} within {d.followup_days} days</dd></div>
                <div><dt className="text-ink-500">Booking style</dt><dd className="font-semibold">{d.sessions?.[0]?.mode === "token" ? "Tokens" : "Time slots"} · ~{d.avg_consult_min} min</dd></div>
              </dl>
              <table className="mt-5 w-full text-[13px]">
                <tbody className="divide-y divide-ink-100">
                  {byDay.map((sessions, w) => (
                    <tr key={w}>
                      <th scope="row" className="w-14 py-2 text-left font-medium text-ink-700">{DAYS[w]}</th>
                      <td className="py-2 tabular text-ink-700">
                        {sessions.length ? sessions.map((s) => `${fmtTime(s.start_time)} – ${fmtTime(s.end_time)}`).join("   ·   ") : <span className="text-ink-300">Closed</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Panel>
          );
        })}
      </div>
      <LeaveModal doctor={leaveFor} onClose={() => setLeaveFor(null)} onDone={(m) => setToast(m)} />
      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}

function LeaveModal({ doctor, onClose, onDone }: { doctor: Doctor | null; onClose: () => void; onDone: (m: string) => void }) {
  const [from, setFrom] = useState(todayISO());
  const [to, setTo] = useState(todayISO());
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  if (!doctor) return null;
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await api<{ informed: number }>(`/doctors/${doctor!.id}/leave`, { method: "POST", body: { from, to, reason } });
      onDone(`Leave saved. ${r.informed} patients offered new times on WhatsApp.`);
      onClose();
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal open onClose={onClose} title={`${doctor.name} on leave`}>
      <form onSubmit={save} className="grid gap-4">
        <p className="text-[14px] text-ink-700">Bookings in these dates are cancelled, any advance fee is refunded, and each patient is offered a new time on WhatsApp.</p>
        <div className="grid grid-cols-2 gap-3">
          <Field label="From"><input type="date" className={inputCls} value={from} min={todayISO()} onChange={(e) => setFrom(e.target.value)} /></Field>
          <Field label="To"><input type="date" className={inputCls} value={to} min={from} onChange={(e) => setTo(e.target.value)} /></Field>
        </div>
        <Field label="Reason shown to patients (optional)"><input className={inputCls} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. attending a conference" /></Field>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" busy={busy}>Save leave and inform patients</Button>
        </div>
      </form>
    </Modal>
  );
}
