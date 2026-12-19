"use client";

import clsx from "clsx";
import {
  CalendarDays, LayoutDashboard, LogOut, Menu, MessageCircle, Settings, Stethoscope, Ticket, UserRound, Users, X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { auth, logout } from "@/lib/api";
import type { User } from "@/lib/types";
import { Logo } from "./Logo";
import { Pia } from "./site/Pia";

const NAV = [
  { href: "/dashboard", label: "Today", icon: LayoutDashboard, roles: ["owner", "admin", "reception", "doctor", "accounts"] },
  { href: "/queue", label: "Live queue", icon: Ticket, roles: ["owner", "admin", "reception", "doctor"] },
  { href: "/appointments", label: "Appointments", icon: CalendarDays, roles: ["owner", "admin", "reception", "doctor", "accounts"] },
  { href: "/inbox", label: "WhatsApp inbox", icon: MessageCircle, roles: ["owner", "admin", "reception"] },
  { href: "/patients", label: "Patients", icon: Users, roles: ["owner", "admin", "reception", "doctor"] },
  { href: "/doctors", label: "Doctors & timings", icon: Stethoscope, roles: ["owner", "admin", "reception"] },
  { href: "/account", label: "My account", icon: UserRound, roles: ["owner", "admin", "reception", "doctor", "accounts"] },
  { href: "/settings", label: "Clinic settings", icon: Settings, roles: ["owner", "admin"] },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const [user, setUser] = useState<User | null>(null);
  const [open, setOpen] = useState(false);
  const [demo, setDemo] = useState(false);
  const [localAcct, setLocalAcct] = useState(false);

  useEffect(() => {
    const u = auth.user();
    if (!auth.token() || !u) {
      router.replace("/login/");
      return;
    }
    if (u.tenant?.onboarded === false) {
      router.replace("/onboarding/");
      return;
    }
    setUser(u);
    setDemo(auth.isDemo());
    setLocalAcct(auth.isLocal());
    const sync = () => setUser(auth.user());
    window.addEventListener("carechat:user", sync);
    return () => window.removeEventListener("carechat:user", sync);
  }, [router]);

  useEffect(() => setOpen(false), [path]);

  if (!user) return null;
  const nav = NAV.filter((n) => n.roles.includes(user.role));

  const sidebar = (
    <nav className="flex h-full flex-col bg-ink-900 px-4 pb-5 pt-6 text-ink-100" aria-label="Main">
      <div className="px-2"><Logo tone="light" /></div>
      <Link href={user.role === "owner" || user.role === "admin" ? "/settings/" : "/account/"} className="mt-7 block rounded-xl bg-ink-800/70 px-3 py-3 transition hover:bg-ink-800">
        <p className="truncate text-[14px] font-semibold text-white">{user.tenant?.name}</p>
        <p className="mt-0.5 flex items-center gap-2 text-[12px] text-ink-300">
          <span className={clsx("h-1.5 w-1.5 rounded-full", demo ? "live-dot bg-pulse-500" : "bg-amber-led")} />
          {demo ? `WhatsApp ${user.tenant?.wa_display_number}` : `WhatsApp ${user.tenant?.wa_display_number ?? ""} · not connected yet`}
        </p>
      </Link>
      <ul className="mt-6 grid gap-1">
        {nav.map(({ href, label, icon: Icon }) => {
          const active = path === href || path.startsWith(href + "/");
          return (
            <li key={href}>
              <Link href={href} aria-current={active ? "page" : undefined}
                className={clsx("flex h-11 items-center gap-3 rounded-xl px-3 text-[14px] transition",
                  active ? "bg-paper text-ink-900 font-semibold" : "text-ink-100/80 hover:bg-ink-800 hover:text-white")}>
                <Icon size={18} aria-hidden />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="mt-auto border-t border-ink-800 pt-4">
        <div className="flex items-center gap-3 px-2">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-pulse-600 font-display text-[13px] font-bold text-white">
            {user.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
          </span>
          <Link href="/account/" className="min-w-0 flex-1 rounded-lg hover:text-white" title="My account">
            <span className="block truncate text-[13px] font-semibold text-white">{user.name}</span>
            <span className="block text-[12px] text-ink-300"><span className="capitalize">{user.role}</span> · My account</span>
          </Link>
          <button
            onClick={async () => { await logout(); router.replace("/login/"); }}
            className="grid h-9 w-9 place-items-center rounded-lg text-ink-300 hover:bg-ink-800 hover:text-white" aria-label="Sign out" title="Sign out">
            <LogOut size={17} />
          </button>
        </div>
      </div>
    </nav>
  );

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[264px_1fr]">
      <aside className="sticky top-0 hidden h-dvh lg:block">{sidebar}</aside>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" onClick={() => setOpen(false)}>
          <div className="absolute inset-0 bg-ink-950/50" />
          <div className="absolute inset-y-0 left-0 w-[280px]" onClick={(e) => e.stopPropagation()}>{sidebar}</div>
        </div>
      )}

      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-ink-100 bg-paper/90 px-4 backdrop-blur lg:hidden">
          <button onClick={() => setOpen(true)} className="grid h-10 w-10 place-items-center rounded-lg hover:bg-ink-100/60" aria-label="Open menu">
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
          <Logo />
        </header>
        {demo && (
          <div className="border-b border-amber-led/40 bg-amber-led/15 px-4 py-2 text-center text-[13px] text-[#7a4a00] sm:px-8">
            You&apos;re exploring the CareChat demo clinic. Changes reset when you reload.{" "}
            <Link href="/signup/" className="font-semibold underline underline-offset-2">Create your own clinic</Link>
            {" · "}
            <Link href="/" className="font-semibold underline underline-offset-2">Back to the website</Link>
          </div>
        )}
        {localAcct && <TrialBanner user={user} />}
        <main className="mx-auto max-w-[1400px] px-4 py-6 sm:px-8 sm:py-8">{children}</main>
      </div>
      {(demo || localAcct) && <Pia />}
    </div>
  );
}

function TrialBanner({ user }: { user: User }) {
  const ends = user.tenant?.trial_ends_at ? new Date(user.tenant.trial_ends_at) : null;
  const days = ends ? Math.max(0, Math.ceil((ends.getTime() - Date.now()) / 864e5)) : 14;
  return (
    <div className="border-b border-pulse-500/30 bg-pulse-100/60 px-4 py-2 text-center text-[13px] text-pulse-700 sm:px-8">
      Free trial · {days} {days === 1 ? "day" : "days"} left. This preview saves your clinic in this browser.{" "}
      <a href={`https://wa.me/917978742766?text=${encodeURIComponent(`Hi CareChat team, I'd like to connect WhatsApp for ${user.tenant?.name ?? "my clinic"}.`)}`}
        target="_blank" rel="noopener" className="font-semibold underline underline-offset-2">Connect WhatsApp with our team</a>
    </div>
  );
}
