"use client";

import clsx from "clsx";
import { Bot, Headset, Mic, Search, Send } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { ago, Button, inputCls, Loading, PageHeader, useApi } from "@/components/ui";
import { api } from "@/lib/api";
import type { Conversation, Message, Paginated } from "@/lib/types";

const REASON: Record<string, string> = {
  red_flag: "Emergency words — call the patient", medical_question: "Medical question for a doctor", complaint: "Complaint",
  requested: "Patient asked for staff", payment: "Payment issue", late_change: "Last-minute change", low_confidence: "Assistant unsure",
  staff_takeover: "Taken over by staff",
};

export default function InboxPage() {
  return <Suspense fallback={<Loading />}><Inbox /></Suspense>;
}

function Inbox() {
  const params = useSearchParams();
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [active, setActive] = useState<number | null>(params.get("c") ? Number(params.get("c")) : null);
  const list = useApi<Paginated<Conversation>>(`/inbox?filter=${filter}${search ? `&search=${encodeURIComponent(search)}` : ""}`, 10000);

  useEffect(() => {
    if (!active && list.data?.data[0]) setActive(list.data.data[0].id);
  }, [active, list.data]);

  return (
    <>
      <PageHeader title="WhatsApp inbox" subtitle="The assistant handles routine chats. Anything medical, urgent or unhappy lands at the top for your team." />
      <div className="grid h-[calc(100dvh-210px)] min-h-[520px] overflow-hidden rounded-2xl border border-ink-100 bg-white md:grid-cols-[340px_1fr]">
        <aside className={clsx("flex min-h-0 flex-col border-r border-ink-100", active && "hidden md:flex")}>
          <div className="grid gap-3 border-b border-ink-100 p-3">
            <label className="relative">
              <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-500" />
              <input className={`${inputCls} h-10 pl-10`} placeholder="Search name or number" value={search} onChange={(e) => setSearch(e.target.value)} />
            </label>
            <div className="flex gap-1 text-[13px]">
              {[["all", "All"], ["human", "Needs staff"], ["ai", "Assistant"], ["unread", "Unread"]].map(([k, l]) => (
                <button key={k} onClick={() => setFilter(k)}
                  className={clsx("rounded-lg px-2.5 py-1.5 transition", filter === k ? "bg-ink-900 text-white" : "text-ink-700 hover:bg-ink-100/60")}>{l}</button>
              ))}
            </div>
          </div>
          <ul className="min-h-0 flex-1 overflow-auto scrollbar-thin">
            {list.data?.data.map((c) => (
              <li key={c.id}>
                <button onClick={() => setActive(c.id)}
                  className={clsx("flex w-full items-start gap-3 border-b border-ink-100/70 px-4 py-3.5 text-left transition", active === c.id ? "bg-pulse-100/50" : "hover:bg-paper")}>
                  <span className={clsx("grid h-10 w-10 shrink-0 place-items-center rounded-full font-display text-[13px] font-bold",
                    c.mode === "human" ? "bg-coral-100 text-coral-600" : "bg-pulse-100 text-pulse-700")}>
                    {(c.contact.name ?? "?").split(" ").map((w) => w[0]).slice(0, 2).join("")}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-[14px] font-semibold">{c.contact.name ?? `+${c.contact.phone}`}</span>
                      <span className="shrink-0 text-[11px] text-ink-500">{ago(c.last_message_at)}</span>
                    </span>
                    <span className="mt-0.5 block truncate text-[13px] text-ink-500">{(c.messages?.[0]?.transcript ?? c.messages?.[0]?.body)?.replace(/\*/g, "")}</span>
                    {c.mode === "human" && <span className="mt-1.5 inline-block rounded-full bg-coral-100 px-2 py-0.5 text-[11px] font-medium text-coral-600">{REASON[c.handoff_reason ?? ""] ?? "Needs staff"}</span>}
                  </span>
                  {c.unread_count > 0 && <span className="mt-1 grid h-5 min-w-5 place-items-center rounded-full bg-pulse-600 px-1.5 text-[11px] font-bold text-white">{c.unread_count}</span>}
                </button>
              </li>
            ))}
            {list.data?.data.length === 0 && <li className="p-8 text-center text-[13px] text-ink-500">No conversations here.</li>}
          </ul>
        </aside>
        {active ? <Thread id={active} onBack={() => setActive(null)} onChange={list.reload} /> : (
          <div className="hidden place-items-center text-[14px] text-ink-500 md:grid">Choose a conversation</div>
        )}
      </div>
    </>
  );
}

function Thread({ id, onBack, onChange }: { id: number; onBack: () => void; onChange: () => void }) {
  const { data, reload, setData } = useApi<{ conversation: Conversation; messages: Message[]; window_open: boolean }>(`/inbox/${id}`, 6000);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => end.current?.scrollIntoView({ block: "end" }), [data?.messages.length, id]);

  if (!data) return <Loading />;
  const c = data.conversation;

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    setErr(null);
    try {
      const msg = await api<Message>(`/inbox/${id}/reply`, { method: "POST", body: { body: text.trim() } });
      setData({ ...data!, conversation: { ...c, mode: "human" }, messages: [...data!.messages, msg] });
      setText("");
      onChange();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Message not sent.");
    } finally {
      setBusy(false);
    }
  }

  async function mode(action: "handback" | "takeover") {
    await api(`/inbox/${id}/${action}`, { method: "POST" });
    reload();
    onChange();
  }

  return (
    <section className="flex min-h-0 flex-col">
      <header className="flex items-center gap-3 border-b border-ink-100 px-5 py-3">
        <button onClick={onBack} className="text-[13px] text-pulse-700 md:hidden">Back</button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold">{c.contact.name ?? `+${c.contact.phone}`}</p>
          <p className="text-[12px] text-ink-500">+{c.contact.phone}</p>
        </div>
        {c.mode === "human" ? (
          <Button size="sm" variant="soft" onClick={() => mode("handback")}><Bot size={15} />Hand back to assistant</Button>
        ) : (
          <Button size="sm" variant="soft" onClick={() => mode("takeover")}><Headset size={15} />Take over chat</Button>
        )}
      </header>
      {c.mode === "human" && c.handoff_reason && (
        <p className="border-b border-coral-100 bg-coral-100/60 px-5 py-2 text-[13px] text-coral-600">{REASON[c.handoff_reason] ?? "Needs staff"} — the assistant is paused for this chat.</p>
      )}
      <div className="chat-wall min-h-0 flex-1 overflow-auto px-4 py-5 scrollbar-thin sm:px-8">
        <div className="mx-auto grid max-w-2xl gap-2">
          {data.messages.map((m) => {
            const mine = m.direction === "out";
            return (
              <div key={m.id} className={clsx("flex", mine ? "justify-end" : "justify-start")}>
                <div className={clsx("max-w-[78%] whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-[14px] leading-snug shadow-sm",
                  mine ? (m.sender === "staff" ? "rounded-tr-sm bg-ink-900 text-white" : "rounded-tr-sm bg-[#d9fdd3]") : "rounded-tl-sm bg-white")}>
                  {m.type === "audio" && <span className="mb-1 flex items-center gap-1.5 text-[12px] text-ink-500"><Mic size={13} />Voice note, transcribed</span>}
                  {(m.transcript ?? m.body)?.replace(/\*/g, "")}
                  <span className={clsx("mt-1 block text-right text-[10px]", mine && m.sender === "staff" ? "text-ink-300" : "text-ink-500")}>
                    {mine ? (m.sender === "staff" ? m.user?.name ?? "Staff" : m.sender === "ai" ? "Assistant" : "Automatic") + " · " : ""}
                    {new Date(m.created_at).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}
                  </span>
                </div>
              </div>
            );
          })}
          <div ref={end} />
        </div>
      </div>
      <form onSubmit={send} className="flex items-center gap-2 border-t border-ink-100 p-3">
        <input className={`${inputCls} flex-1`} placeholder={data.window_open ? "Reply as the clinic…" : "24-hour window closed — patient must message first"}
          value={text} onChange={(e) => setText(e.target.value)} disabled={!data.window_open} />
        <Button type="submit" variant="go" busy={busy} disabled={!data.window_open} aria-label="Send"><Send size={16} /></Button>
      </form>
      {err && <p className="px-4 pb-3 text-[13px] text-coral-600">{err}</p>}
    </section>
  );
}
