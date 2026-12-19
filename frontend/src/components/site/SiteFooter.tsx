"use client";

import { Mail, MessageCircle, Phone } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { SITE, waLink } from "@/lib/site";

/* Brand marks drawn inline (the icon set has no brand logos). */
const ICONS = {
  facebook: <path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.5V4.4c-.3 0-1.2-.1-2.2-.1-2.2 0-3.8 1.4-3.8 3.9v2.3H8v3h2.5V21h3z" fill="currentColor" />,
  instagram: (
    <g fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.3" cy="6.7" r="0.9" fill="currentColor" stroke="none" />
    </g>
  ),
  x: <path d="M17.8 3.5h3l-6.6 7.5 7.8 9.5h-6.1l-4.8-6-5.4 6H2.6l7-8L2.2 3.5h6.2l4.3 5.5 5.1-5.5zm-1 15.3h1.7L7.3 5.1H5.5l11.3 13.7z" fill="currentColor" />,
} as const;

const SOCIAL: { key: keyof typeof ICONS; label: string }[] = [
  { key: "facebook", label: "Facebook" },
  { key: "instagram", label: "Instagram" },
  { key: "x", label: "X" },
];

const COLS: { title: string; links: { label: string; href: string }[] }[] = [
  { title: "Product", links: [
    { label: "Features", href: "/#features" }, { label: "How it works", href: "/#how" },
    { label: "Pricing", href: "/#pricing" }, { label: "Live demo", href: "/login/?demo=1" },
  ] },
  { title: "Get started", links: [
    { label: "Create an account", href: "/signup/" }, { label: "Clinic sign-in", href: "/login/" },
    { label: "Questions clinics ask", href: "/#faq" }, { label: "Talk to us", href: "/#contact" },
  ] },
];

export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="relative overflow-hidden bg-ink-950 text-ink-300">
      <div aria-hidden className="pointer-events-none absolute -left-32 -top-40 h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(31,181,143,0.16),transparent_65%)]" />

      <div className="relative mx-auto max-w-[1240px] px-5 pt-10 sm:px-8">
        <div className="grid gap-8 lg:grid-cols-[1.35fr_0.8fr_0.8fr_1.1fr]">
          {/* Brand */}
          <div>
            <Link href="/" aria-label="CareChat home" className="inline-block"><Logo tone="light" size="lg" /></Link>
            <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-ink-100/75">
              The WhatsApp front desk for clinics and hospitals in India. Bookings, OPD tokens, reminders and reports — answered day and night.
            </p>
            <div className="mt-5 flex gap-2.5">
              {SOCIAL.map(({ key, label }) => {
                const url = SITE.social[key];
                return (
                  <a key={key} href={url || "#"} target={url ? "_blank" : undefined} rel={url ? "noopener" : undefined}
                    onClick={(e) => { if (!url) e.preventDefault(); }}
                    aria-label={url ? `CareChat on ${label}` : `${label} (coming soon)`} title={url ? label : `${label} — coming soon`}
                    className="grid h-11 w-11 place-items-center rounded-full bg-white/[0.06] text-ink-100 ring-1 ring-white/10 transition duration-200 hover:-translate-y-0.5 hover:bg-pulse-500 hover:text-ink-950 hover:ring-pulse-500">
                    <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden>{ICONS[key]}</svg>
                  </a>
                );
              })}
            </div>
          </div>

          {/* Links */}
          {COLS.map((c) => (
            <nav key={c.title} aria-label={c.title}>
              <p className="text-[13px] font-semibold text-white">{c.title}</p>
              <ul className="mt-4 grid gap-2.5 text-[14.5px]">
                {c.links.map((l) => (
                  <li key={l.label}><Link href={l.href} className="transition hover:text-white">{l.label}</Link></li>
                ))}
              </ul>
            </nav>
          ))}

          {/* Contact */}
          <div>
            <p className="text-[13px] font-semibold text-white">Contact</p>
            <ul className="mt-4 grid gap-3 text-[14.5px]">
              <li>
                <a href={waLink("Hi CareChat team, I'd like to know more for my clinic.")} target="_blank" rel="noopener"
                  className="inline-flex items-center gap-2.5 rounded-xl bg-[#25d366] px-4 py-2.5 text-[14px] font-semibold text-ink-950 transition hover:brightness-105">
                  <MessageCircle size={16} aria-hidden />Chat on WhatsApp
                </a>
              </li>
              {SITE.phones.map((ph) => (
                <li key={ph}><a href={`tel:${ph.replace(/\s/g, "")}`} className="flex items-center gap-2.5 tabular transition hover:text-white"><Phone size={15} className="text-pulse-500" aria-hidden />{ph}</a></li>
              ))}
              <li><a href={`mailto:${SITE.email}`} className="flex items-center gap-2.5 transition hover:text-white"><Mail size={15} className="text-pulse-500" aria-hidden />{SITE.email}</a></li>
            </ul>
          </div>
        </div>

        {/* Wordmark */}
        <p aria-hidden className="pointer-events-none -mb-2 mt-6 select-none whitespace-nowrap text-center font-brand text-[18vw] font-bold leading-[0.8] tracking-[-0.03em] text-transparent [-webkit-text-stroke:1px_rgba(147,181,186,0.18)] lg:text-[120px]">
          CareChat
        </p>
      </div>

      <div className="relative border-t border-white/10">
        <div className="mx-auto flex max-w-[1240px] flex-col gap-3 px-5 py-4 text-[13px] sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>© {year} {SITE.name} · {SITE.domain}</p>
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <Link href="/terms/" className="hover:text-white">Terms</Link>
            <Link href="/privacy/" className="hover:text-white">Privacy</Link>
            <span>Built by <a href={SITE.companyUrl} target="_blank" rel="noopener" className="font-semibold text-white hover:underline">{SITE.company}</a></span>
          </p>
        </div>
      </div>
    </footer>
  );
}
