export function Logo({ tone = "dark", compact = false }: { tone?: "light" | "dark"; compact?: boolean }) {
  const text = tone === "light" ? "text-white" : "text-ink-900";
  return (
    <span className="flex items-center gap-2.5">
      {/* Speech bubble holding a token tick — WhatsApp front desk + OPD token */}
      <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden>
        <path d="M17 3C9.3 3 3 8.9 3 16.1c0 3 1.1 5.8 3 8L4.6 30.5l6.6-2.6c1.8.7 3.8 1.1 5.8 1.1 7.7 0 14-5.9 14-13S24.7 3 17 3Z" fill="#1fb58f" />
        <rect x="11" y="10.5" width="12" height="11" rx="2.5" fill="#0c2a31" />
        <path d="M14.2 16.2l2 2 3.8-4.2" stroke="#ffb547" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {!compact && (
        <span className={`font-display text-[20px] font-bold tracking-[-0.015em] ${text}`}>
          Care<span className="text-pulse-500">Chat</span>
        </span>
      )}
    </span>
  );
}
