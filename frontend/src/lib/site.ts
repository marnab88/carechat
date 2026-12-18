/** Public site details — change here and every page and Pia pick it up. */
export const SITE = {
  name: "CareChat",
  domain: "picassistclinic.in",
  url: "https://picassistclinic.in",
  tagline: "WhatsApp front desk for clinics & hospitals",
  email: "info@picassist.in",
  phones: ["+91 79787 42766", "+91 98612 14269"],
  /** WhatsApp number (digits only, with country code) that receives demo requests and Pia handoffs. */
  whatsapp: "917978742766",
  company: "PicSoftware",
  companyUrl: "https://picsoftware.in",
};

export const waLink = (text: string) => `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(text)}`;
