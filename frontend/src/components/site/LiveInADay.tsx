import { CheckCircle2, Loader2, PartyPopper, Plug, QrCode, Stethoscope } from "lucide-react";
import type { ReactNode } from "react";

/* "Live in a day": three steps on one path, each with a small live visual. Pure CSS animation. */

const STEPS = [
  {
    when: "Morning", icon: Plug, anim: "icon-pop", title: "Connect your WhatsApp number",
    text: "We guide you through Meta's official sign-up on a call. Use your clinic number or a new one.",
    visual: (
      <div className="flex items-center gap-3 rounded-2xl bg-white p-4 ring-1 ring-ink-100">
        <span className="grid h-10 w-10 place-items-center rounded-full bg-[#25d366] text-white"><Plug size={17} aria-hidden /></span>
        <span className="min-w-0 flex-1"><span className="block text-[13px] font-semibold">WhatsApp Business</span><span className="block text-[12px] tabular text-ink-500">+91 98765 43210</span></span>
        <span className="relative h-6 w-[104px]">
          <span className="swap-a absolute inset-0 flex items-center justify-end gap-1 text-[11px] font-semibold text-[#8a5200]"><Loader2 size={12} className="animate-spin" aria-hidden />Connecting</span>
          <span className="swap-b absolute inset-0 flex items-center justify-end"><span className="rounded-full bg-pulse-100 px-2.5 py-1 text-[11px] font-semibold text-pulse-700">Connected ✓</span></span>
        </span>
      </div>
    ),
  },
  {
    when: "Afternoon", icon: Stethoscope, anim: "icon-bob", title: "Add doctors, fees and timings",
    text: "Slots or tokens, morning and evening OPD, leaves and holidays. Set them once and the assistant follows them.",
    visual: (
      <div className="rounded-2xl bg-white p-4 ring-1 ring-ink-100">
        <p className="flex items-center justify-between text-[13px] font-semibold"><span className="flex items-center gap-2"><Stethoscope size={15} className="text-pulse-600" aria-hidden />Dr. Ananya Mishra</span><span className="tabular text-ink-500">₹500</span></p>
        <div className="mt-3 grid grid-cols-7 gap-1 text-center text-[11px] font-semibold" aria-hidden>
          {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
            <span key={i} className={`rounded-md py-1.5 ${i < 6 ? "chip-on" : "bg-paper text-ink-300"}`} style={i < 6 ? { animationDelay: `${i * 250}ms` } : undefined}>{d}</span>
          ))}
        </div>
        <p className="mt-2 text-[12px] text-ink-500">10:00–1:30 · 5:00–8:30 · tokens</p>
      </div>
    ),
  },
  {
    when: "Evening", icon: QrCode, anim: "icon-pop", title: "Put up the QR standee",
    text: "Patients scan, say hi, and book. Your reception watches the queue fill on the dashboard.",
    visual: (
      <div className="flex items-center gap-4 rounded-2xl bg-ink-900 p-4 text-white">
        <span className="relative grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-xl bg-white text-ink-900">
          <QrCode size={44} aria-hidden />
          <span className="qr-scan absolute inset-x-1 h-0.5 rounded-full bg-pulse-500 shadow-[0_0_10px_2px_rgba(31,181,143,0.8)]" aria-hidden />
        </span>
        <span><span className="block text-[13px] font-semibold">Scan to book on WhatsApp</span><span className="block text-[12px] text-ink-300">Sunrise Clinic · no app needed</span></span>
      </div>
    ),
  },
];

export function LiveInADay() {
  return (
    <div>
      {/* Path with three stops (desktop) */}
      <div className="relative hidden lg:block" aria-hidden>
        <div className="absolute left-[16.66%] right-[16.66%] top-[52px] h-[3px] rounded-full bg-[repeating-linear-gradient(90deg,#1fb58f_0_10px,transparent_10px_18px)] opacity-50" />
        <div className="track-dot absolute top-[46px] h-[15px] w-[15px] rounded-full bg-amber-led shadow-[0_0_0_6px_rgba(255,181,71,0.25),0_0_18px_4px_rgba(255,181,71,0.7)]" />
      </div>

      <ol className="relative grid gap-6 lg:grid-cols-3">
        {STEPS.map((s, n) => {
          const I = s.icon;
          return (
            <li key={s.title} className="relative flex flex-col items-stretch">
              {/* Stop */}
              <div className="flex items-center gap-4 lg:flex-col lg:gap-2">
                <span className="order-2 text-[12px] font-bold uppercase tracking-wide text-pulse-700 lg:order-1">{s.when}</span>
                <span className="relative order-1 grid h-[72px] w-[72px] shrink-0 place-items-center lg:order-2">
                  <span className="absolute inset-0 animate-ping rounded-3xl bg-pulse-500/20 [animation-duration:2.4s]" style={{ animationDelay: `${n * 800}ms` }} aria-hidden />
                  <span className="relative grid h-[72px] w-[72px] place-items-center rounded-3xl bg-[linear-gradient(140deg,#16c07a,#0f7a5f)] text-white shadow-[0_16px_34px_-12px_rgba(31,181,143,0.9)] ring-4 ring-white">
                    <I size={30} className={s.anim} aria-hidden />
                  </span>
                  <span className="absolute -right-2 -top-2 grid h-7 w-7 place-items-center rounded-full bg-amber-led font-display text-[13px] font-extrabold text-ink-950 ring-4 ring-white tabular">{n + 1}</span>
                </span>
              </div>

              {/* Card */}
              <Card>
                {s.visual}
                <h3 className="mt-5 font-display text-[21px] font-bold leading-tight">{s.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-ink-700">{s.text}</p>
              </Card>
            </li>
          );
        })}
      </ol>

      {/* Finish */}
      <div className="mt-10 flex justify-center">
        <div className="flex items-center gap-3 rounded-full bg-ink-900 py-2 pl-2 pr-5 text-white shadow-[0_18px_40px_-18px_rgba(12,42,49,0.8)]">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-amber-led text-ink-950"><PartyPopper size={19} className="icon-ring" aria-hidden /></span>
          <span className="text-[15px] font-semibold">Next morning: your first patients book on WhatsApp</span>
          <CheckCircle2 size={18} className="text-pulse-500" aria-hidden />
        </div>
      </div>
    </div>
  );
}

function Card({ children }: { children: ReactNode }) {
  return (
    <div className="mt-5 flex flex-1 flex-col rounded-3xl bg-paper p-5 ring-1 ring-ink-100 transition duration-300 hover:-translate-y-1 hover:bg-white hover:shadow-[0_24px_50px_-28px_rgba(12,42,49,0.5)]">
      {children}
    </div>
  );
}
