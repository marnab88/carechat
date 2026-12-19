"use client";

import "./globals.css";
import { ErrorPanel } from "@/components/ErrorPanel";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body>
        <ErrorPanel error={error} reset={reset} area="global" />
      </body>
    </html>
  );
}
