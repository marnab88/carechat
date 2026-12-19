import Link from "next/link";
import { Logo } from "./Logo";
import { SITE } from "@/lib/site";

export function LegalPage({ title, updated, sections }: { title: string; updated: string; sections: [string, string][] }) {
  return (
    <div className="min-h-dvh bg-paper">
      <header className="bg-ink-900">
        <div className="mx-auto flex max-w-[860px] items-center justify-between px-5 py-5 sm:px-8">
          <Link href="/" aria-label="CareChat home"><Logo tone="light" /></Link>
          <Link href="/signup/" className="text-[14px] text-ink-100 hover:text-white">Create an account</Link>
        </div>
      </header>
      <main className="mx-auto max-w-[760px] px-5 py-14 sm:px-8">
        <h1 className="font-display text-[40px] font-bold tracking-[-0.02em]">{title}</h1>
        <p className="mt-2 text-[14px] text-ink-500">Last updated {updated}</p>
        <div className="mt-10 grid gap-8">
          {sections.map(([h, b]) => (
            <section key={h}>
              <h2 className="font-display text-[20px] font-bold">{h}</h2>
              <p className="mt-2 whitespace-pre-line text-[16px] leading-relaxed text-ink-700">{b}</p>
            </section>
          ))}
        </div>
        <p className="mt-12 border-t border-ink-100 pt-6 text-[14px] text-ink-500">
          Questions? Write to {SITE.email} or call {SITE.phones[0]}. <Link href="/" className="font-semibold text-pulse-700 hover:underline">Back to the website</Link>
        </p>
      </main>
    </div>
  );
}
