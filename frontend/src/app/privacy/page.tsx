import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: "Privacy policy — CareChat" };

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy" updated="19 December 2026" sections={[
      ["Roles under the DPDP Act", "Your clinic is the Data Fiduciary for its patients' data. CareChat acts as your Data Processor and handles patient data only to provide the service to your clinic."],
      ["What we collect", "Clinic account details (names, emails, phone numbers of your team), clinic settings, and — for patients who message your WhatsApp number — their name, number, chosen appointments, messages and documents your staff send them."],
      ["Patient consent", "Before storing anything, the assistant shows patients a notice and asks for consent. Patients can withdraw by replying STOP, and your clinic can erase a patient's data on request."],
      ["Where data is stored", "Hosted data is stored on servers in India and encrypted in transit and at rest. Only your clinic's team can see your clinic's data."],
      ["Who we share it with", "We use Meta (WhatsApp) to deliver messages and, if you enable payments, your chosen payment gateway. We don't sell data or use it for advertising."],
      ["Website visitors", `When you chat with Pia on ${SITE.domain} and share details for a demo, we use them only to contact you about CareChat.`],
      ["Preview accounts", "Accounts created on the online preview are saved in your own browser's storage on that device. Clearing your browser data removes them."],
      ["Your rights", `You can ask to see, correct or delete your data at any time by writing to ${SITE.email}.`],
    ]} />
  );
}
