import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://picassistclinic.in"),
  title: "CareChat — WhatsApp front desk for clinics & hospitals",
  description:
    "Patients book appointments, get OPD tokens, reminders and reports on WhatsApp — in Hindi, Odia and 8 more languages. Your reception sees every booking and queue move live.",
  openGraph: {
    title: "CareChat — WhatsApp front desk for clinics & hospitals",
    description: "Booking, live OPD queue, reminders and reports on WhatsApp. Live in a day.",
    url: "https://picassistclinic.in",
    siteName: "CareChat",
    images: ["/og.png"],
    locale: "en_IN",
    type: "website",
  },
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = { themeColor: "#0c2a31" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // translate="no": browser page-translation rewrites text nodes, which makes React crash when switching pages.
    <html lang="en" translate="no">
      <head>
        <meta name="google" content="notranslate" />
      </head>
      <body className="notranslate">{children}</body>
    </html>
  );
}
