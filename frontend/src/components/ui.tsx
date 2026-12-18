"use client";

import clsx from "clsx";
import { Loader2, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import type { ApptStatus } from "@/lib/types";

/** Fetch with loading/error state and optional polling (live screens refresh every few seconds). */
export function useApi<T>(path: string | null, pollMs?: number) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const live = useRef(true);

  const load = useCallback(async () => {
    if (!path) return;
    try {
      const res = await api<T>(path);
      if (live.current) {
        setData(res);
        setError(null);
      }
    } catch (e) {
      if (live.current) setError(e instanceof Error ? e.message : "Couldn't load this page.");
    } finally {
      if (live.current) setLoading(false);
    }
  }, [path]);

  useEffect(() => {
    live.current = true;
    setLoading(true);
    load();
    if (!pollMs) return () => { live.current = false; };
    const t = setInterval(load, pollMs);
    return () => { live.current = false; clearInterval(t); };
  }, [load, pollMs]);

  return { data, error, loading, reload: load, setData };
}

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "soft" | "danger" | "go"; busy?: boolean; size?: "sm" | "md" };

export function Button({ variant = "primary", busy, size = "md", className, children, disabled, ...rest }: BtnProps) {
  return (
    <button
      {...rest}
      disabled={disabled || busy}
      className={clsx(
        "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition disabled:cursor-not-allowed disabled:opacity-60",
        size === "sm" ? "h-9 px-3 text-[13px]" : "h-11 px-4 text-[14px]",
        variant === "primary" && "bg-ink-900 text-white hover:bg-ink-800",
        variant === "go" && "bg-pulse-600 text-white hover:bg-pulse-700",
        variant === "soft" && "bg-ink-100/70 text-ink-900 hover:bg-ink-100",
        variant === "ghost" && "text-ink-700 hover:bg-ink-100/60",
        variant === "danger" && "bg-coral-100 text-coral-600 hover:bg-coral-100/70",
        className,
      )}
    >
      {busy && <Loader2 size={16} className="animate-spin" />}
      {children}
    </button>
  );
}

const STATUS: Record<ApptStatus, { label: string; cls: string }> = {
  held: { label: "Awaiting payment", cls: "bg-amber-led/20 text-[#8a5200]" },
  booked: { label: "Booked", cls: "bg-ink-100 text-ink-700" },
  confirmed: { label: "Confirmed", cls: "bg-sky-100 text-sky-800" },
  arrived: { label: "Arrived", cls: "bg-pulse-100 text-pulse-700" },
  in_consult: { label: "With doctor", cls: "bg-amber-led/25 text-[#8a5200]" },
  done: { label: "Done", cls: "bg-ink-900 text-white" },
  no_show: { label: "No-show", cls: "bg-coral-100 text-coral-600" },
  cancelled: { label: "Cancelled", cls: "bg-ink-100/60 text-ink-500 line-through" },
};

export function StatusChip({ status }: { status: ApptStatus }) {
  const s = STATUS[status];
  return <span className={clsx("inline-flex h-6 items-center rounded-full px-2.5 text-[12px] font-medium", s.cls)}>{s.label}</span>;
}

export function SourceTag({ source }: { source: string }) {
  const map: Record<string, string> = { whatsapp: "WhatsApp", walk_in: "Walk-in", reception: "Phone", website: "Website" };
  return (
    <span className={clsx("text-[12px] font-medium", source === "whatsapp" ? "text-pulse-700" : "text-ink-500")}>{map[source] ?? source}</span>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-[28px] font-bold tracking-[-0.01em] text-ink-900">{title}</h1>
        {subtitle && <p className="mt-1 text-[14px] text-ink-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ className, children }: { className?: string; children: React.ReactNode }) {
  return <section className={clsx("rounded-2xl border border-ink-100 bg-white", className)}>{children}</section>;
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink-950/50 p-4" role="dialog" aria-modal="true" aria-label={title} onMouseDown={onClose}>
      <div className={clsx("max-h-[90dvh] w-full overflow-auto rounded-2xl bg-white p-6 shadow-2xl", wide ? "max-w-2xl" : "max-w-md")} onMouseDown={(e) => e.stopPropagation()}>
        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-display text-[20px] font-bold text-ink-900">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-lg text-ink-500 hover:bg-ink-100/60"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="grid gap-1.5">
      <span className="text-[13px] font-medium text-ink-800">{label}</span>
      {children}
      {hint && <span className="text-[12px] text-ink-500">{hint}</span>}
    </label>
  );
}

export const inputCls = "h-11 w-full rounded-xl border border-ink-100 bg-white px-3.5 text-[14px] text-ink-900 outline-none transition focus:border-pulse-500 focus:ring-4 focus:ring-pulse-100";

export function Loading() {
  return (
    <div className="grid place-items-center py-24 text-ink-500" role="status">
      <Loader2 className="animate-spin" />
      <span className="sr-only">Loading</span>
    </div>
  );
}

export function ErrorNote({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="rounded-2xl bg-coral-100 p-5 text-[14px] text-coral-600">
      {message} {onRetry && <button onClick={onRetry} className="ml-2 font-semibold underline">Try again</button>}
    </div>
  );
}

export function Toast({ message, onDone }: { message: string | null; onDone: () => void }) {
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(onDone, 3200);
    return () => clearTimeout(t);
  }, [message, onDone]);
  if (!message) return null;
  return (
    <div role="status" className="animate-bubble fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-ink-900 px-4 py-3 text-[14px] font-medium text-white shadow-xl">
      {message}
    </div>
  );
}

export const fmtTime = (t: string | null | undefined) => {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  const ap = h >= 12 ? "PM" : "AM";
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${ap}`;
};

export const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;

export const ago = (isoStr: string | null) => {
  if (!isoStr) return "";
  const m = Math.round((Date.now() - new Date(isoStr).getTime()) / 60000);
  if (m < 1) return "now";
  if (m < 60) return `${m}m`;
  if (m < 1440) return `${Math.floor(m / 60)}h`;
  return `${Math.floor(m / 1440)}d`;
};
