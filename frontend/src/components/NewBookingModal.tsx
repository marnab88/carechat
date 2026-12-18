"use client";

import clsx from "clsx";
import { useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import type { Doctor, SessionAvailability } from "@/lib/types";
import { Button, Field, fmtTime, inputCls, Modal, todayISO } from "./ui";

/** Reception books a phone caller or registers a walk-in (gets the next token). */
export function NewBookingModal({
  open, onClose, onBooked, doctors, defaultDoctorId, walkIn = false,
}: {
  open: boolean; onClose: () => void; onBooked: (msg: string) => void; doctors: Doctor[]; defaultDoctorId?: number; walkIn?: boolean;
}) {
  const [doctorId, setDoctorId] = useState<number | undefined>(defaultDoctorId);
  const [date, setDate] = useState(todayISO());
  const [sessions, setSessions] = useState<SessionAvailability[] | null>(null);
  const [pick, setPick] = useState<{ session_id: number; slot_time?: string } | null>(null);
  const [form, setForm] = useState({ name: "", phone: "", age: "", gender: "", reason: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setDoctorId(defaultDoctorId ?? doctors[0]?.id);
      setDate(todayISO());
      setForm({ name: "", phone: "", age: "", gender: "", reason: "" });
      setPick(null);
      setError(null);
    }
  }, [open, defaultDoctorId, doctors]);

  useEffect(() => {
    if (!open || !doctorId) return;
    setSessions(null);
    setPick(null);
    api<{ sessions: SessionAvailability[] }>(`/doctors/${doctorId}/availability?date=${date}`)
      .then((r) => {
        setSessions(r.sessions);
        const tok = r.sessions.find((s) => s.mode === "token");
        if (walkIn && tok) setPick({ session_id: tok.session_id });
      })
      .catch(() => setSessions([]));
  }, [open, doctorId, date, walkIn]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!doctorId || !pick || !form.name.trim()) {
      setError("Choose a doctor, a time and enter the patient's name.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const a = await api<{ token_no: number; booking_code: string }>("/appointments", {
        method: "POST",
        body: {
          doctor_id: doctorId, date, session_id: pick.session_id, slot_time: pick.slot_time ?? null,
          name: form.name.trim(), phone: form.phone || null, age: form.age ? Number(form.age) : null,
          gender: form.gender || null, reason: form.reason || null, source: walkIn ? "walk_in" : "reception",
        },
      });
      onBooked(walkIn ? `Token ${a.token_no} given to ${form.name.trim()}` : `Booked ${form.name.trim()} · ${a.booking_code}`);
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? Object.values(err.errors ?? {})[0]?.[0] ?? err.message : "Couldn't save the booking.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={walkIn ? "Register walk-in" : "New booking"} wide>
      <form onSubmit={save} className="grid gap-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Doctor">
            <select className={inputCls} value={doctorId ?? ""} onChange={(e) => setDoctorId(Number(e.target.value))}>
              {doctors.map((d) => <option key={d.id} value={d.id}>{d.name} — {d.speciality}</option>)}
            </select>
          </Field>
          <Field label="Date">
            <input type="date" className={inputCls} value={date} min={todayISO()} onChange={(e) => setDate(e.target.value)} disabled={walkIn} />
          </Field>
        </div>

        <div>
          <p className="mb-2 text-[13px] font-medium text-ink-800">Time</p>
          {sessions === null ? (
            <p className="text-[13px] text-ink-500">Checking availability…</p>
          ) : sessions.length === 0 ? (
            <p className="rounded-xl bg-ink-100/50 px-4 py-3 text-[13px] text-ink-700">No openings on this date. Try another date or doctor.</p>
          ) : (
            <div className="grid gap-3">
              {sessions.map((s) => s.mode === "token" ? (
                <button type="button" key={s.session_id} onClick={() => setPick({ session_id: s.session_id })}
                  className={clsx("flex items-center justify-between rounded-xl border px-4 py-3 text-left text-[14px] transition",
                    pick?.session_id === s.session_id ? "border-pulse-500 bg-pulse-100/60" : "border-ink-100 hover:border-ink-300")}>
                  <span>{fmtTime(s.start)} – {fmtTime(s.end)} <span className="text-ink-500">· token system</span></span>
                  <span className="font-display font-bold tabular">Next token {s.next_token}</span>
                </button>
              ) : (
                <div key={s.session_id}>
                  <p className="mb-1.5 text-[12px] text-ink-500">{fmtTime(s.start)} – {fmtTime(s.end)}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {s.slots.map((t) => (
                      <button type="button" key={t} onClick={() => setPick({ session_id: s.session_id, slot_time: t })}
                        className={clsx("h-9 rounded-lg border px-3 text-[13px] tabular transition",
                          pick?.slot_time === t && pick.session_id === s.session_id ? "border-pulse-600 bg-pulse-600 text-white" : "border-ink-100 hover:border-ink-300")}>
                        {fmtTime(t)}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Patient name"><input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></Field>
          <Field label="WhatsApp number" hint="We'll send the confirmation and queue updates here.">
            <input className={inputCls} inputMode="tel" placeholder="98765 43210" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </Field>
          <Field label="Age"><input className={inputCls} inputMode="numeric" value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value.replace(/\D/g, "") })} /></Field>
          <Field label="Gender">
            <select className={inputCls} value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
              <option value="">—</option><option value="female">Female</option><option value="male">Male</option><option value="other">Other</option>
            </select>
          </Field>
        </div>
        <Field label="Reason for visit"><input className={inputCls} placeholder="e.g. fever, follow-up" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} /></Field>

        {error && <p role="alert" className="rounded-xl bg-coral-100 px-4 py-3 text-[14px] text-coral-600">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="go" busy={busy}>{walkIn ? "Give token" : "Book appointment"}</Button>
        </div>
      </form>
    </Modal>
  );
}
