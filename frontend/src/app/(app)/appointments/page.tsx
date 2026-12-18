"use client";

import { CalendarPlus, Search } from "lucide-react";
import { useState } from "react";
import { NewBookingModal } from "@/components/NewBookingModal";
import { Button, ErrorNote, fmtTime, inputCls, Loading, PageHeader, Panel, rupees, SourceTag, StatusChip, Toast, todayISO, useApi } from "@/components/ui";
import { api } from "@/lib/api";
import type { Appointment, Doctor, Paginated } from "@/lib/types";

export default function AppointmentsPage() {
  const [date, setDate] = useState(todayISO());
  const [doctorId, setDoctorId] = useState("");
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const qs = new URLSearchParams({ date, ...(doctorId && { doctor_id: doctorId }), ...(status && { status }), ...(search && { search }) });
  const { data, error, loading, reload } = useApi<Paginated<Appointment>>(`/appointments?${qs}`);
  const { data: doctors } = useApi<Doctor[]>("/doctors");

  async function cancel(a: Appointment) {
    if (!confirm(`Cancel ${a.patient?.name}'s booking ${a.booking_code}? The patient will be told on WhatsApp.`)) return;
    await api(`/appointments/${a.id}/cancel`, { method: "POST", body: { reason: "Cancelled by clinic" } });
    setToast("Booking cancelled");
    reload();
  }

  return (
    <>
      <PageHeader title="Appointments" subtitle={data ? `${data.total} on this day` : undefined}
        actions={<Button variant="go" onClick={() => setOpen(true)}><CalendarPlus size={17} />New booking</Button>} />

      <div className="mb-4 grid gap-3 sm:grid-cols-[180px_220px_180px_1fr]">
        <input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} aria-label="Date" />
        <select className={inputCls} value={doctorId} onChange={(e) => setDoctorId(e.target.value)} aria-label="Doctor">
          <option value="">All doctors</option>
          {doctors?.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
        <select className={inputCls} value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status">
          <option value="">Any status</option>
          {["booked", "confirmed", "arrived", "in_consult", "done", "no_show", "cancelled"].map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
        </select>
        <label className="relative">
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-500" />
          <input className={`${inputCls} pl-10`} placeholder="Name, phone or booking ID" value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
      </div>

      {loading && !data ? <Loading /> : error && !data ? <ErrorNote message={error} onRetry={reload} /> : (
        <Panel className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-[14px]">
            <thead className="border-b border-ink-100 text-[12px] text-ink-500">
              <tr>
                <th className="px-5 py-3 font-medium">Token / time</th>
                <th className="px-3 py-3 font-medium">Patient</th>
                <th className="px-3 py-3 font-medium">Doctor</th>
                <th className="px-3 py-3 font-medium">Reason</th>
                <th className="px-3 py-3 font-medium">Booked via</th>
                <th className="px-3 py-3 font-medium">Fee</th>
                <th className="px-3 py-3 font-medium">Status</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {data?.data.length === 0 && (
                <tr><td colSpan={8} className="px-5 py-14 text-center text-ink-500">No appointments match. Change the date or filters, or add a booking.</td></tr>
              )}
              {data?.data.map((a) => (
                <tr key={a.id} className="hover:bg-paper">
                  <td className="px-5 py-3"><span className="font-display font-bold tabular">#{a.token_no}</span> <span className="text-ink-500 tabular">{fmtTime(a.slot_time)}</span></td>
                  <td className="px-3 py-3">
                    <span className="block font-medium">{a.patient?.name}</span>
                    <span className="text-[12px] text-ink-500">{a.booking_code}{a.patient?.contact?.phone ? ` · +${a.patient.contact.phone}` : ""}</span>
                  </td>
                  <td className="px-3 py-3"><span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full" style={{ background: a.doctor?.color ?? "#3f727c" }} />{a.doctor?.name}</span></td>
                  <td className="max-w-[200px] truncate px-3 py-3 text-ink-700">{a.reason ?? "—"}</td>
                  <td className="px-3 py-3"><SourceTag source={a.source} /></td>
                  <td className="px-3 py-3 tabular">{rupees(a.fee)}{a.payment_status === "paid" && <span className="ml-1 text-[12px] text-pulse-700">paid</span>}</td>
                  <td className="px-3 py-3"><StatusChip status={a.status} /></td>
                  <td className="px-5 py-3 text-right">
                    {["booked", "confirmed"].includes(a.status) && <Button size="sm" variant="ghost" className="text-coral-600" onClick={() => cancel(a)}>Cancel</Button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      )}

      {doctors && <NewBookingModal open={open} onClose={() => setOpen(false)} doctors={doctors} onBooked={(m) => { setToast(m); reload(); }} />}
      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}
