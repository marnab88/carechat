/* eslint-disable @next/next/no-img-element */
// CareChat brand: speech bubble with medical cross and heart (public/brand/carechat-mark.png)
// beside the wordmark in Poppins — "Care" deep teal, "Chat" green, as in the master logo.
export function Logo({ tone = "dark", compact = false, size = "md" }: { tone?: "light" | "dark"; compact?: boolean; size?: "md" | "lg" }) {
  const lg = size === "lg";
  const care = tone === "light" ? "text-white" : "text-[#0f5a63]";
  return (
    <span className={`flex items-center ${lg ? "gap-3" : "gap-2.5"}`}>
      <img src="/brand/carechat-mark.png" alt={compact ? "CareChat" : ""} width={lg ? 48 : 36} height={lg ? 48 : 36} className={`shrink-0 ${lg ? "h-12 w-12" : "h-9 w-9"}`} />
      {!compact && (
        <span className={`font-brand font-bold leading-none tracking-[-0.01em] ${lg ? "text-[28px]" : "text-[21px]"}`}>
          <span className={care}>Care</span>
          <span className="bg-gradient-to-r from-[#14a58a] to-[#16c07a] bg-clip-text text-transparent">Chat</span>
        </span>
      )}
    </span>
  );
}
