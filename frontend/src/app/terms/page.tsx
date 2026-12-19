import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: "Terms of service — CareChat" };

export default function TermsPage() {
  return (
    <LegalPage title="Terms of service" updated="19 December 2026" sections={[
      ["Who we are", `CareChat (${SITE.domain}) is a WhatsApp front-desk service for clinics and hospitals, provided by ${SITE.company}. By creating an account you agree to these terms on behalf of your clinic.`],
      ["Free trial", "New clinics get a 14-day free trial. No payment details are needed. At the end of the trial you can choose a paid plan or stop using the service."],
      ["Your responsibilities", "You must have the right to use the WhatsApp number you connect, collect patient consent where the law requires it, and keep your staff logins secure. You remain responsible for all clinical advice and decisions; CareChat's assistant does not give medical advice."],
      ["WhatsApp and Meta", "Messages are sent through Meta's WhatsApp Business Platform and are subject to Meta's own policies and per-message charges, which we pass on at cost."],
      ["Plans and payment", "Paid plans are billed monthly or yearly in advance, plus GST. You can cancel at any time; the plan stays active until the end of the paid period."],
      ["Acceptable use", "You may not use CareChat to send spam, to message people who have opted out, or for anything unlawful."],
      ["Availability", "We work to keep CareChat available around the clock but can't promise it will never be interrupted. We are not liable for indirect losses arising from downtime."],
      ["Ending the service", "You can delete your account from My account at any time. We may suspend accounts that break these terms."],
      ["Preview note", "The online preview stores clinic accounts in your own browser until your clinic is moved to the hosted service."],
    ]} />
  );
}
