"use client";

import clsx from "clsx";
import Link from "next/link";
import { ago, ErrorNote, Loading, PageHeader, Panel, rupees, useApi } from "@/components/ui";
import type { Dashboard } from "@/lib/types";

const REASON: Record<string, string> = {
  red_flag: "Emergency words", medical_question: "Medical question", complaint: "Complaint",
  requested: "Asked for staff", payment: "Payment", late_change: "Late change", low_confidence: "Needs help",
};

export default function DashboardPage() {
  const { data, error, loading, reload } = useApi<Dashboard>("/dashboard", 15000);
  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorNote message={error} onRetry={reload} />;
  if (!data) return null;
  const s = data.summary;
  const total = s.whatsapp_bookings + s.walk_ins || 1;
  const waShare = Math.round((s.whatsapp_bookings / Math.max(1, s.appointments)) * 100);
  const max = Math.max(...data.trend.map((t) => t.whatsapp + t.other), 1);
  const date = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });

  return (
    <>
      <PageHeader title="Today" subtitle={date} actions={<Link href="/queue" className="inline-flex h-11 items-center rounded-xl bg-ink-900 px-4 text-[14px] font-semibold text-white hover:bg-ink-800">Open live queue</Link>} />

      {/* Headline strip: what the owner checks first */}
      <Panel className="grid overflow-hidden sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Patients today" value={s.appointments} note={`${s.completed} seen · ${s.waiting} waiting`} />
        <Stat label="Booked on WhatsApp" value={`${waShare}%`} note={`${s.whatsapp_bookings} bookings without a phone call`} accent />
        <Stat label="No-shows" value={s.no_shows} note={`${s.cancelled} cancelled in advance`} />
        <Stat label="Collected online" value={rupees(s.collections)} note={`${s.new_patients} new patients`} />
      </Panel>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Panel className="p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-[18px] font-bold">Bookings, last 14 days</h2>
            <p className="flex items-center gap-4 text-[12px] text-ink-500">
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-pulse-500" />WhatsApp</span>
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-ink-300" />Walk-in &amp; phone</span>
            </p>
          </div>
          <div className="mt-6 flex h-[220px] items-end gap-[6px]" role="img" aria-label="Bar chart of daily bookings">
            {data.trend.map((t, i) => {
              const day = new Date(t.date + "T00:00:00");
              return (
                <div key={t.date} className="group flex flex-1 flex-col items-center gap-2">
                  <div className="relative flex w-full flex-col justify-end" style={{ height: 190 }}>
                    <span className="pointer-events-none absolute -top-1 left-1/2 hidden -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md bg-ink-900 px-2 py-1 text-[11px] text-white group-hover:block">
                      {t.whatsapp} WhatsApp · {t.other} other
                    </span>
                    <div className="w-full rounded-t-[4px] bg-pulse-500" style={{ height: `${(t.whatsapp / max) * 100}%` }} />
                    <div className={clsx("w-full bg-ink-300", "rounded-b-[2px]")} style={{ height: `${(t.other / max) * 100}%` }} />
                  </div>
                  <span className={clsx("text-[11px] tabular", i === data.trend.length - 1 ? "font-semibold text-ink-900" : "text-ink-500")}>
                    {day.getDate()}
                  </span>
                </div>
              );
            })}
          </div>
        </Panel>

        <Panel className="p-6">
          <h2 className="font-display text-[18px] font-bold">Doctors today</h2>
          <ul className="mt-4 grid gap-4">
            {s.by_doctor.map((d) => (
              <li key={d.id}>
                <div className="flex justify-between text-[14px]">
                  <span className="flex items-center gap-2 font-medium"><span className="h-2.5 w-2.5 rounded-full" style={{ background: d.color ?? "#3f727c" }} />{d.name}</span>
                  <span className="tabular text-ink-500">{d.done} of {d.total}</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-ink-100/70">
                  <div className="h-full rounded-full" style={{ width: `${(d.done / Math.max(1, d.total)) * 100}%`, background: d.color ?? "#3f727c" }} />
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-6 border-t border-ink-100 pt-4 text-[13px] text-ink-500">
            Walk-ins are {Math.round((s.walk_ins / total) * 100)}% of today&apos;s footfall.
          </p>
        </Panel>
      </div>

      <Panel className="mt-6">
        <div className="flex items-center justify-between px-6 pt-5">
          <h2 className="font-display text-[18px] font-bold">WhatsApp conversations</h2>
          <Link href="/inbox" className="text-[14px] font-medium text-pulse-700 hover:underline">Open inbox</Link>
        </div>
        <p className="px-6 pt-1 text-[13px] text-ink-500">
          {s.chats} chats today · the assistant sent {s.ai_replies} replies · {s.needs_human} waiting for your team
        </p>
        <ul className="mt-3 divide-y divide-ink-100">
          {data.recent_chats.map((c) => (
            <li key={c.id}>
              <Link href={`/inbox?c=${c.id}`} className="flex items-center gap-4 px-6 py-3.5 hover:bg-paper">
                <span className={clsx("grid h-10 w-10 shrink-0 place-items-center rounded-full font-display text-[13px] font-bold",
                  c.mode === "human" ? "bg-coral-100 text-coral-600" : "bg-pulse-100 text-pulse-700")}>
                  {c.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 text-[14px] font-semibold">
                    {c.name}
                    {c.mode === "human" && <span className="rounded-full bg-coral-100 px-2 py-0.5 text-[11px] font-medium text-coral-600">{REASON[c.handoff_reason ?? ""] ?? "Needs staff"}</span>}
                  </span>
                  <span className="block truncate text-[13px] text-ink-500">{c.last?.replace(/\*/g, "")}</span>
                </span>
                <span className="text-[12px] text-ink-500">{ago(c.at)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Panel>
    </>
  );
}

function Stat({ label, value, note, accent }: { label: string; value: React.ReactNode; note: string; accent?: boolean }) {
  return (
    <div className={clsx("border-ink-100 p-6 sm:[&:not(:last-child)]:border-r", accent && "bg-ink-900 text-white")}>
      <p className={clsx("text-[13px]", accent ? "text-ink-300" : "text-ink-500")}>{label}</p>
      <p className={clsx("mt-2 font-display text-[38px] font-bold leading-none tabular", accent && "text-amber-led")}>{value}</p>
      <p className={clsx("mt-2 text-[13px]", accent ? "text-ink-100/80" : "text-ink-500")}>{note}</p>
    </div>
  );
}
