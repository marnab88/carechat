"use client";

import { useEffect, useState } from "react";

const RELOAD_KEY = "carechat_chunk_reload";

/** True when the error comes from a page file that no longer exists after a new deployment. */
function isStaleBuild(error: Error) {
  const text = `${error.name} ${error.message}`;
  return /ChunkLoadError|Loading chunk|Loading CSS chunk|dynamically imported module|Failed to fetch|Importing a module script failed/i.test(text);
}

/**
 * Shown instead of a blank "Application error" page.
 * - After a new deployment, old tabs ask for files that no longer exist: reload once, silently.
 * - Anything else: show what happened, with retry, home and "reset preview data" actions.
 */
/** Short "where it broke" lines from the stack, so a screenshot is enough to find the bug. */
function where(error: Error) {
  return (error.stack ?? "")
    .split("\n")
    .filter((l) => /\.js|\.tsx?|at /.test(l))
    .slice(0, 5)
    .map((l) => l.trim().replace(/https?:\/\/[^/]+/g, "").replace(/\?dpl=[^:)]+/g, ""))
    .join("\n");
}

function browserName() {
  if (typeof navigator === "undefined") return "";
  const ua = navigator.userAgent;
  const m = ua.match(/(Edg|OPR|Firefox|Chrome|Version)\/(\d+)/);
  return m ? `${m[1] === "Edg" ? "Edge" : m[1] === "Version" ? "Safari" : m[1]} ${m[2]}` : ua.slice(0, 60);
}

export function ErrorPanel({ error, reset, area = "page" }: { error: Error & { digest?: string }; reset: () => void; area?: string }) {
  const [reloading, setReloading] = useState(false);

  useEffect(() => {
    console.error(error);
    if (isStaleBuild(error)) {
      let last = 0;
      try { last = Number(sessionStorage.getItem(RELOAD_KEY) ?? 0); } catch { /* ignore */ }
      if (Date.now() - last > 30_000) {
        try { sessionStorage.setItem(RELOAD_KEY, String(Date.now())); } catch { /* ignore */ }
        setReloading(true);
        window.location.reload();
      }
    }
  }, [error]);

  function resetPreviewData() {
    try {
      for (const store of [localStorage, sessionStorage]) {
        Object.keys(store).filter((k) => k.startsWith("carechat_") || k.startsWith("pac_")).forEach((k) => store.removeItem(k));
      }
    } catch { /* ignore */ }
    window.location.href = "/login/";
  }

  if (reloading) {
    return <div className="grid min-h-[60vh] place-items-center text-[15px] text-ink-500">Loading the latest version…</div>;
  }

  return (
    <div className="mx-auto grid min-h-[60vh] max-w-lg place-items-center px-6 py-16">
      <div className="w-full rounded-2xl border border-ink-100 bg-white p-7">
        <h1 className="font-display text-[24px] font-bold text-ink-900">This page didn&apos;t load</h1>
        <p className="mt-2 text-[15px] text-ink-700">Try again first. If it keeps happening, send us a screenshot of this box.</p>
        <p className="mt-4 break-words rounded-xl bg-paper px-4 py-3 font-mono text-[12px] text-ink-700">
          {error.name}: {error.message || "Unknown error"}{error.digest ? ` (ref ${error.digest})` : ""}
        </p>
        <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap break-all rounded-xl bg-paper px-4 py-3 font-mono text-[11px] leading-relaxed text-ink-500">
{`${area} · ${browserName()}\n${where(error)}`}
        </pre>
        <div className="mt-6 flex flex-wrap gap-2">
          <button onClick={() => window.location.reload()} className="h-11 rounded-xl bg-ink-900 px-4 text-[14px] font-semibold text-white hover:bg-ink-800">Reload page</button>
          <button onClick={reset} className="h-11 rounded-xl bg-ink-100/70 px-4 text-[14px] font-semibold text-ink-900 hover:bg-ink-100">Try again</button>
          <a href="/dashboard/" className="flex h-11 items-center rounded-xl px-4 text-[14px] font-semibold text-ink-700 hover:bg-ink-100/60">Go to Today</a>
        </div>
        <button onClick={resetPreviewData} className="mt-5 text-[13px] text-coral-600 underline-offset-2 hover:underline">
          Reset this browser&apos;s preview data and sign in again
        </button>
      </div>
    </div>
  );
}
