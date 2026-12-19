import { AlertTriangle, BellRing, CheckCheck, FileText, IndianRupee, Megaphone, Mic, Phone, Play } from "lucide-react";
import type { ReactNode } from "react";

/* ---------- WhatsApp-style building blocks ---------- */

export function Bubble({ me, children, time, className = "", delay }: { me?: boolean; children: ReactNode; time?: string; className?: string; delay?: number }) {
  return (
    <div className={`flex ${me ? "justify-end" : "justify-start"} ${delay !== undefined ? "hero-reveal" : ""}`} style={delay !== undefined ? { animationDelay: `${delay}ms` } : undefined}>
      <div className={`max-w-[86%] rounded-2xl px-3 py-2 text-[13px] leading-snug text-[#14262a] shadow-[0_1px_0_rgba(12,42,49,0.08)] ${me ? "rounded-tr-md bg-[#d9f7e3]" : "rounded-tl-md bg-white"} ${className}`}>
        {children}
        {time && (
          <span className="mt-0.5 flex items-center justify-end gap-1 text-[10px] text-ink-500">
            {time}{me && <CheckCheck size={12} className="text-[#3b9be0]" aria-hidden />}
          </span>
        )}
      </div>
    </div>
  );
}

export function ChatButton({ children, strong }: { children: ReactNode; strong?: boolean }) {
  return (
    <span className={`flex h-8 items-center justify-center rounded-lg px-3 text-[12.5px] font-semibold ${strong ? "bg-pulse-600 text-white" : "border border-ink-100 bg-white text-pulse-700"}`}>
      {children}
    </span>
  );
}

function ChatHeader({ name, sub }: { name: string; sub: string }) {
  return (
    <div className="flex items-center gap-2.5 bg-[#0f4c49] px-4 pb-3 pt-4 text-white">
      <span className="grid h-9 w-9 place-items-center rounded-full bg-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/carechat-mark.png" alt="" className="h-7 w-7" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14px] font-semibold">{name}</span>
        <span className="block text-[11px] text-white/70">{sub}</span>
      </span>
      <Phone size={16} className="text-white/80" aria-hidden />
    </div>
  );
}

/* ---------- Hero: the phone, the token board and two facts ---------- */

export function HeroStage() {
  return (
    <div className="relative mx-auto w-full max-w-[560px] pb-6 pt-28 sm:pt-14 lg:pt-6" aria-label="A patient booking on WhatsApp at night, and the clinic's token board">
      {/* Token board */}
      <div className="hero-reveal absolute right-0 top-0 z-20 w-[230px] overflow-hidden rounded-2xl shadow-[0_24px_60px_-20px_rgba(0,0,0,0.6)] ring-1 ring-white/10 sm:w-[260px]" style={{ animationDelay: "150ms" }}>
        <div className="led-panel px-5 py-4">
          <div className="flex items-center justify-between text-[11px]">
            <span className="led-text font-semibold">OPD 1 · Dr. Ananya Mishra</span>
            <span className="flex items-center gap-1.5 text-white/70"><span className="live-dot h-1.5 w-1.5 rounded-full bg-pulse-500" />Live</span>
          </div>
          <div className="mt-2 flex items-end justify-between">
            <div>
              <p className="led-text text-[11px]">Now serving</p>
              <p className="led-digits led-digits-sm font-display text-[76px] font-extrabold leading-[0.85] tabular">14</p>
            </div>
            <dl className="space-y-1 pb-1 text-right text-[11px]">
              <div><dt className="inline text-white/55">Next </dt><dd className="led-text inline">15 · 16</dd></div>
              <div><dt className="inline text-white/55">Wait </dt><dd className="led-text inline">~8 min</dd></div>
            </dl>
          </div>
        </div>
      </div>

      {/* Phone */}
      <div className="relative z-10 mx-auto w-[300px] rounded-[38px] bg-[#0b1d21] p-2.5 shadow-[0_40px_90px_-30px_rgba(0,0,0,0.75)] ring-1 ring-white/10 sm:w-[318px] lg:ml-16">
        <div className="overflow-hidden rounded-[30px]">
          <ChatHeader name="Sunrise Clinic" sub="Asha · clinic assistant · online" />
          <div className="chat-wall flex h-[440px] flex-col justify-end gap-2 overflow-hidden px-3 py-3">
            <Bubble me time="11:42 PM" delay={350}>
              <span className="flex items-center gap-2 text-ink-700"><Mic size={14} aria-hidden /> <span className="h-1 w-24 rounded-full bg-[repeating-linear-gradient(90deg,#4f8f80_0_2px,transparent_2px_4px)]" /> 0:06</span>
              <span className="mt-1 block text-[11.5px] italic text-ink-500">“Kal Dr. Ananya ka appointment milega?”</span>
            </Bubble>
            <Bubble time="11:42 PM" delay={900}>
              Haan ji 🙏 Dr. Ananya Mishra has these times tomorrow:
              <span className="mt-2 grid grid-cols-3 gap-1.5"><ChatButton>10:30</ChatButton><ChatButton strong>11:00</ChatButton><ChatButton>5:30</ChatButton></span>
            </Bubble>
            <Bubble me time="11:43 PM" delay={1450}>11:00</Bubble>
            <Bubble time="11:43 PM" delay={2000}>
              <span className="font-semibold">✅ Booked · Token 7</span>
              <span className="block">Tomorrow 11:00 AM with Dr. Ananya Mishra. I&apos;ll message you when 3 patients are ahead.</span>
              <span className="mt-2 grid"><ChatButton>Pay ₹500 by UPI</ChatButton></span>
            </Bubble>
          </div>
        </div>
        <div className="hero-reveal absolute -left-24 top-[56%] hidden rounded-2xl bg-white px-4 py-3 text-ink-900 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.55)] xl:block" style={{ animationDelay: "2400ms" }}>
          <p className="text-[11px] font-medium text-ink-500">Booked at 11:43 PM</p>
          <p className="text-[14px] font-semibold">while the clinic was closed</p>
        </div>
      </div>

      {/* Fact */}
      <div className="hero-reveal absolute bottom-0 right-2 z-20 flex items-center gap-3 rounded-2xl bg-white px-4 py-3 text-ink-900 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.55)]" style={{ animationDelay: "2700ms" }}>
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-amber-led/25 text-[#8a5200]"><BellRing size={18} aria-hidden /></span>
        <span>
          <span className="block text-[11px] font-medium text-ink-500">Tomorrow, 9:00 AM</span>
          <span className="block text-[14px] font-semibold">Reminder goes out by itself</span>
        </span>
      </div>
    </div>
  );
}

/* ---------- Feature tiles ---------- */

function Wall({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`chat-wall flex flex-col gap-2 rounded-2xl p-3 ${className}`}>{children}</div>;
}

export function BookingMock() {
  return (
    <Wall>
      <Bubble me>Book for my mother</Bubble>
      <Bubble>
        Which doctor?
        <span className="mt-2 grid gap-1.5">
          <ChatButton>Dr. Ananya Mishra · General</ChatButton>
          <ChatButton strong>Dr. Rohan Patnaik · Child</ChatButton>
          <ChatButton>Dr. Sneha Das · Dental</ChatButton>
        </span>
      </Bubble>
    </Wall>
  );
}

export function QueueMock() {
  return (
    <div className="rounded-2xl bg-white p-4 ring-1 ring-ink-100">
      <div className="flex items-center justify-between">
        <p className="text-[13px] font-semibold">Your token <span className="font-display text-[22px] text-pulse-700 tabular">18</span></p>
        <span className="rounded-full bg-amber-led/25 px-2.5 py-1 text-[11px] font-semibold text-[#8a5200]">~20 min</span>
      </div>
      <div className="mt-3 flex gap-1.5" aria-hidden>
        {[14, 15, 16, 17, 18].map((n) => (
          <span key={n} className={`grid h-8 flex-1 place-items-center rounded-lg text-[12px] font-semibold tabular ${n === 14 ? "bg-ink-900 text-amber-led" : n === 18 ? "bg-pulse-500 text-white" : "bg-paper text-ink-500"}`}>{n}</span>
        ))}
      </div>
      <p className="mt-3 text-[12.5px] text-ink-700">Now serving 14 · 3 ahead of you. We&apos;ll tell you when to leave home.</p>
    </div>
  );
}

export function VoiceMock() {
  return (
    <Wall>
      <Bubble me>
        <span className="flex items-center gap-2 text-ink-700">
          <span className="grid h-6 w-6 place-items-center rounded-full bg-pulse-600 text-white"><Play size={11} fill="currentColor" aria-hidden /></span>
          <span className="h-5 w-28 bg-[repeating-linear-gradient(90deg,#4f8f80_0_2px,transparent_2px_5px)] [mask-image:linear-gradient(0deg,transparent_15%,#000_15%,#000_85%,transparent_85%)]" />
          0:09
        </span>
      </Bubble>
      <p className="px-1 text-[11.5px] text-ink-500">Odia voice note understood as: <span className="font-medium text-ink-700">“Book a follow-up with Dr. Das on Saturday”</span></p>
    </Wall>
  );
}

export function ReminderMock() {
  return (
    <Wall>
      <Bubble>
        <span className="flex items-center gap-1.5 font-semibold"><BellRing size={13} aria-hidden /> Reminder</span>
        Your visit with Dr. Rohan Patnaik is tomorrow at 10:30 AM.
        <span className="mt-2 grid grid-cols-2 gap-1.5"><ChatButton strong>Confirm</ChatButton><ChatButton>Reschedule</ChatButton></span>
      </Bubble>
    </Wall>
  );
}

export function DelayMock() {
  return (
    <div className="rounded-2xl bg-white p-4 ring-1 ring-ink-100">
      <p className="flex items-center gap-2 text-[13px] font-semibold"><Megaphone size={15} className="text-coral-600" aria-hidden /> Dr. Mishra is 30 min late</p>
      <div className="mt-3 flex items-center gap-2">
        <span className="flex -space-x-2" aria-hidden>
          {["SB", "AN", "PS", "MS"].map((i, n) => (
            <span key={i} className={`grid h-7 w-7 place-items-center rounded-full text-[10px] font-bold ring-2 ring-white ${["bg-pulse-100 text-pulse-700", "bg-amber-led/30 text-[#8a5200]", "bg-coral-100 text-coral-600", "bg-ink-100 text-ink-700"][n]}`}>{i}</span>
          ))}
        </span>
        <span className="text-[12.5px] text-ink-700">18 waiting patients told the new time</span>
      </div>
    </div>
  );
}

export function PaymentMock() {
  return (
    <div className="rounded-2xl bg-white p-4 ring-1 ring-ink-100">
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-pulse-100 text-pulse-700"><IndianRupee size={18} aria-hidden /></span>
        <span className="flex-1">
          <span className="block text-[12px] text-ink-500">Consultation fee · UPI</span>
          <span className="block font-display text-[22px] font-bold tabular">₹500</span>
        </span>
        <span className="rounded-full bg-pulse-100 px-2.5 py-1 text-[11px] font-semibold text-pulse-700">Paid</span>
      </div>
      <p className="mt-2 text-[12px] text-ink-500">Straight to the clinic&apos;s account. Slot confirmed.</p>
    </div>
  );
}

export function ReportMock() {
  return (
    <Wall>
      <Bubble time="4:20 PM">
        <span className="flex items-center gap-2.5 rounded-lg bg-paper px-2.5 py-2">
          <FileText size={22} className="text-coral-600" aria-hidden />
          <span><span className="block text-[12.5px] font-semibold">CBC_Report.pdf</span><span className="block text-[10.5px] text-ink-500">2 pages</span></span>
        </span>
        <span className="mt-1.5 block">Your blood test report is ready.</span>
      </Bubble>
    </Wall>
  );
}

export function SafetyMock() {
  return (
    <Wall>
      <Bubble me>Papa ko chest pain ho raha hai</Bubble>
      <Bubble className="!bg-coral-100">
        <span className="flex items-center gap-1.5 font-semibold text-coral-600"><AlertTriangle size={13} aria-hidden /> This may be an emergency</span>
        Call 108 now. Our staff has been alerted and will call you.
      </Bubble>
    </Wall>
  );
}
