"use client";

import clsx from "clsx";
import type { DoctorInput } from "@/lib/demo";
import { Field, inputCls } from "./ui";

export const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export const blankDoctor = (): DoctorInput => ({
  name: "", speciality: "", fee: 500, mode: "slot", days: [1, 2, 3, 4, 5, 6],
  morning: ["10:00", "13:30"], evening: ["17:00", "20:30"], slot_minutes: 10,
});

export function doctorProblem(d: DoctorInput): string | null {
  if (d.name.trim().length < 2) return "Enter the doctor's name.";
  if (!d.days.length) return "Pick at least one working day.";
  if (!d.morning && !d.evening) return "Turn on a morning or evening session.";
  for (const r of [d.morning, d.evening]) if (r && r[0] >= r[1]) return "Each session must end after it starts.";
  return null;
}

/** Name, speciality, fee, booking style, days and two daily sessions. */
export function DoctorForm({ value, onChange }: { value: DoctorInput; onChange: (d: DoctorInput) => void }) {
  const set = (patch: Partial<DoctorInput>) => onChange({ ...value, ...patch });
  const session = (key: "morning" | "evening", label: string, def: [string, string]) => {
    const on = !!value[key];
    return (
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex w-28 items-center gap-2 text-[14px]">
          <input type="checkbox" className="h-4 w-4 accent-[#14946f]" checked={on} onChange={(e) => set({ [key]: e.target.checked ? def : null } as Partial<DoctorInput>)} />
          {label}
        </label>
        <input type="time" aria-label={`${label} start`} className={clsx(inputCls, "h-10 w-[120px]")} disabled={!on} value={value[key]?.[0] ?? def[0]}
          onChange={(e) => set({ [key]: [e.target.value, value[key]?.[1] ?? def[1]] } as Partial<DoctorInput>)} />
        <span className="text-ink-500">to</span>
        <input type="time" aria-label={`${label} end`} className={clsx(inputCls, "h-10 w-[120px]")} disabled={!on} value={value[key]?.[1] ?? def[1]}
          onChange={(e) => set({ [key]: [value[key]?.[0] ?? def[0], e.target.value] } as Partial<DoctorInput>)} />
      </div>
    );
  };

  return (
    <div className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Doctor's name"><input className={inputCls} placeholder="Dr. Ananya Mishra" value={value.name} onChange={(e) => set({ name: e.target.value })} /></Field>
        <Field label="Speciality"><input className={inputCls} placeholder="General Physician" value={value.speciality} onChange={(e) => set({ speciality: e.target.value })} /></Field>
        <Field label="Consultation fee (₹)"><input className={inputCls} inputMode="numeric" value={String(value.fee)} onChange={(e) => set({ fee: Number(e.target.value.replace(/\D/g, "") || 0) })} /></Field>
        <Field label="How patients book" hint={value.mode === "token" ? "Patients get a token number for the session" : "Patients pick an exact time"}>
          <select className={inputCls} value={value.mode} onChange={(e) => set({ mode: e.target.value as DoctorInput["mode"] })}>
            <option value="slot">Time slots</option>
            <option value="token">Token numbers (OPD queue)</option>
          </select>
        </Field>
      </div>
      <div>
        <p className="mb-2 text-[13px] font-medium text-ink-800">Working days</p>
        <div className="flex flex-wrap gap-1.5">
          {DAY_LABELS.map((l, i) => {
            const on = value.days.includes(i);
            return (
              <button type="button" key={l} aria-pressed={on} onClick={() => set({ days: on ? value.days.filter((x) => x !== i) : [...value.days, i].sort() })}
                className={clsx("h-9 w-12 rounded-lg border text-[13px] font-medium transition", on ? "border-pulse-600 bg-pulse-600 text-white" : "border-ink-100 text-ink-700 hover:border-ink-300")}>
                {l}
              </button>
            );
          })}
        </div>
      </div>
      <div className="grid gap-2">
        <p className="text-[13px] font-medium text-ink-800">Sessions</p>
        {session("morning", "Morning", ["10:00", "13:30"])}
        {session("evening", "Evening", ["17:00", "20:30"])}
      </div>
    </div>
  );
}
