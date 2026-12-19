/* eslint-disable @next/next/no-img-element */
// CareChat brand: speech bubble with medical cross and heart (public/brand/carechat-mark.png)
// beside the wordmark in Poppins — "Care" deep teal, "Chat" green, as in the master logo.
export function Logo({ tone = "dark", compact = false }: { tone?: "light" | "dark"; compact?: boolean }) {
  const care = tone === "light" ? "text-white" : "text-[#0f5a63]";
  return (
    <span className="flex items-center gap-2.5">
      <img src="/brand/carechat-mark.png" alt={compact ? "CareChat" : ""} width={36} height={36} className="h-9 w-9 shrink-0" />
      {!compact && (
        <span className="font-brand text-[21px] font-bold leading-none tracking-[-0.01em]">
          <span className={care}>Care</span>
          <span className="bg-gradient-to-r from-[#14a58a] to-[#16c07a] bg-clip-text text-transparent">Chat</span>
        </span>
      )}
    </span>
  );
}
