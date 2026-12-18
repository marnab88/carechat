"use client";

import clsx from "clsx";
import { Clock, Megaphone, Play, UserPlus, UserRoundCheck } from "lucide-react";
import { useState } from "react";
import { NewBookingModal } from "@/components/NewBookingModal";
import { Button, ErrorNote, fmtTime, Loading, Modal, PageHeader, SourceTag, StatusChip, Toast, useApi } from "@/components/ui";
import { api } from "@/lib/api";
import type { Appointment, Doctor, QueueColumn } from "@/lib/types";

export default function QueuePage() {
  const { data, error, loading, reload } = useApi<QueueColumn[]>("/queue", 8000);
  const { data: doctors } = useApi<Doctor[]>("/doctors");
  const [toast, setToast] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [walkIn, setWalkIn] = useState<number | null>(null);
  const [delayFor, setDelayFor] = useState<QueueColumn["doctor"] | null>(null);

  async function act(key: string, path: string, msg: string) {
    setBusy(key);
    try {
      await api(path, { method: "POST" });
      setToast(msg);
      await reload();
    } catch (e) {
      setToast(e instanceof Error ? e.message : "That didn't work.");
    } finally {
      setBusy(null);
    }
  }

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorNote message={error} onRetry={reload} />;

  return (
    <>
      <PageHeader
        title="Live queue"
        subtitle="Patients waiting on WhatsApp see their position update as you call each token."
        actions={<Button variant="go" onClick={() => setWalkIn(data?.[0]?.doctor.id ?? 0)}><UserPlus size={17} />Register walk-in</Button>}
      />

      <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
        {data?.map((col) => (
          <section key={col.doctor.id} className="flex flex-col overflow-hidden rounded-2xl border border-ink-100 bg-white">
            {/* Token display */}
            <div className="led-panel flex items-center gap-4 px-5 py-4">
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-semibold text-white">{col.doctor.name}</p>
                <p className="text-[12px] text-ink-300">
                  {col.doctor.speciality} · {col.done} of {col.total} seen
                  {col.doctor.running_late_min > 0 && <span className="text-amber-led"> · running {col.doctor.running_late_min} min late</span>}
                </p>
              </div>
              <div className="text-right">
                <p className="led-text text-[11px]">Now serving</p>
                <p className="led-digits led-digits-sm font-display text-[64px] font-extrabold leading-[0.9] tabular">{col.current?.token_no ?? "–"}</p>
              </div>
            </div>

            <div className="flex items-center gap-2 border-b border-ink-100 px-4 py-3">
              <Button size="sm" variant="primary" busy={busy === `next-${col.doctor.id}`}
                onClick={() => act(`next-${col.doctor.id}`, `/queue/doctors/${col.doctor.id}/next`, `Called next patient for ${col.doctor.name}`)}>
                <Play size={14} />Call next
              </Button>
              <Button size="sm" variant="soft" onClick={() => setWalkIn(col.doctor.id)}><UserPlus size={14} />Walk-in</Button>
              <Button size="sm" variant="ghost" className="ml-auto" onClick={() => setDelayFor(col.doctor)}><Megaphone size={14} />Delay</Button>
            </div>

            {col.current && (
              <div className="flex items-center gap-3 bg-amber-led/10 px-4 py-3">
                <span className="font-display text-[20px] font-bold tabular text-[#8a5200]">{col.current.token_no}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-semibold">{col.current.patient?.name}</span>
                  <span className="block truncate text-[12px] text-ink-500">{col.current.reason}</span>
                </span>
                <StatusChip status="in_consult" />
              </div>
            )}

            <ol className="max-h-[420px] flex-1 divide-y divide-ink-100 overflow-auto scrollbar-thin">
              {col.waiting.length === 0 && (
                <li className="px-4 py-8 text-center text-[13px] text-ink-500">No one waiting. Walk-ins and WhatsApp bookings appear here.</li>
              )}
              {col.waiting.map((a, i) => (
                <QueueRow key={a.id} a={a} position={i + 1} avg={col.doctor.avg_consult_min} late={col.doctor.running_late_min} hasCurrent={!!col.current}
                  busy={busy}
                  onArrive={() => act(`arr-${a.id}`, `/queue/appointments/${a.id}/arrive`, `${a.patient?.name} marked arrived`)}
                  onNoShow={() => act(`ns-${a.id}`, `/queue/appointments/${a.id}/no-show`, `${a.patient?.name} marked no-show`)} />
              ))}
            </ol>
          </section>
        ))}
      </div>

      {doctors && (
        <NewBookingModal open={walkIn !== null} walkIn onClose={() => setWalkIn(null)} doctors={doctors}
          defaultDoctorId={walkIn ?? undefined} onBooked={(m) => { setToast(m); reload(); }} />
      )}
      <DelayModal doctor={delayFor} onClose={() => setDelayFor(null)} onDone={(m) => { setToast(m); reload(); }} />
      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}

function QueueRow({ a, position, avg, late, hasCurrent, busy, onArrive, onNoShow }: {
  a: Appointment; position: number; avg: number; late: number; hasCurrent: boolean; busy: string | null; onArrive: () => void; onNoShow: () => void;
}) {
  const eta = (position - 1 + (hasCurrent ? 1 : 0)) * avg + late;
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <span className={clsx("grid h-9 w-9 shrink-0 place-items-center rounded-lg font-display text-[15px] font-bold tabular",
        a.status === "arrived" ? "bg-pulse-100 text-pulse-700" : "bg-ink-100/60 text-ink-700")}>{a.token_no}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14px] font-medium">{a.patient?.name}{a.patient?.age ? <span className="text-ink-500"> · {a.patient.age}</span> : null}</span>
        <span className="flex items-center gap-2 text-[12px] text-ink-500">
          {a.slot_time && <span className="tabular">{fmtTime(a.slot_time)}</span>}
          <SourceTag source={a.source} />
          <span className="flex items-center gap-1"><Clock size={11} />~{eta} min</span>
        </span>
      </span>
      {a.status === "arrived" ? (
        <StatusChip status="arrived" />
      ) : (
        <span className="flex gap-1">
          <Button size="sm" variant="soft" busy={busy === `arr-${a.id}`} onClick={onArrive} title="Mark arrived"><UserRoundCheck size={14} />Arrived</Button>
          <Button size="sm" variant="ghost" busy={busy === `ns-${a.id}`} onClick={onNoShow} className="text-coral-600">No-show</Button>
        </span>
      )}
    </li>
  );
}

function DelayModal({ doctor, onClose, onDone }: { doctor: QueueColumn["doctor"] | null; onClose: () => void; onDone: (m: string) => void }) {
  const [busy, setBusy] = useState(false);
  if (!doctor) return null;
  async function send(minutes: number) {
    setBusy(true);
    try {
      const r = await api<{ informed: number }>(`/doctors/${doctor!.id}/delay`, { method: "POST", body: { minutes } });
      onDone(minutes ? `${r.informed} patients told ${doctor!.name} is ${minutes} min late` : `Delay cleared for ${doctor!.name}`);
      onClose();
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal open onClose={onClose} title={`${doctor.name} running late?`}>
      <p className="text-[14px] text-ink-700">Every patient still waiting today gets a WhatsApp message with the new estimate and an option to reschedule.</p>
      <div className="mt-5 grid grid-cols-3 gap-2">
        {[15, 30, 60].map((m) => <Button key={m} variant="soft" busy={busy} onClick={() => send(m)}>{m} min</Button>)}
      </div>
      {doctor.running_late_min > 0 && <Button variant="ghost" className="mt-3 w-full" onClick={() => send(0)}>Doctor is back on time</Button>}
    </Modal>
  );
}
