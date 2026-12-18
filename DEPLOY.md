# Putting CareChat live on picassistclinic.in

The file **carechat-site-picassistclinic.in.zip** is the finished website: the public site with Pia,
the login page and the clickable demo clinic. It is plain HTML/JS, so it runs on any web host with no Node.js or PHP.

Pick **one** of the options below.

---

## Option A — Hostinger / cPanel / any shared hosting (most common in India)

1. In your hosting panel, add the domain **picassistclinic.in** (Hostinger: *Websites → Add website*; cPanel: *Domains*).
2. Open **File Manager → public_html** for that domain and delete the default `index.html` / `default.php`.
3. Upload `carechat-site-picassistclinic.in.zip` into `public_html` and **Extract** it there.
   `index.html`, `login/`, `_next/` and `.htaccess` must sit directly inside `public_html` (not in a sub-folder).
   Turn on "Show hidden files" to check `.htaccess` is there.
4. Turn on the free SSL certificate (Hostinger: *Security → SSL*; cPanel: *SSL/TLS Status → Run AutoSSL*).
5. Open https://picassistclinic.in — done. The `.htaccess` file forces https and handles page links.

If the domain was bought somewhere else (GoDaddy, BigRock, Namecheap), point its **nameservers** to your host
(e.g. Hostinger: `ns1.dns-parking.com`, `ns2.dns-parking.com`) or set an **A record** `@` → your hosting IP. It can take a few hours.

## Option B — Netlify (free, about 5 minutes)

1. Unzip `carechat-site-picassistclinic.in.zip` on your computer.
2. Go to https://app.netlify.com/drop and drag the unzipped folder onto the page.
3. *Domain management → Add a domain* → `picassistclinic.in`, then at your domain registrar either use Netlify DNS
   (change nameservers to the four Netlify shows) or add: `A  @  75.2.60.5` and `CNAME  www  <your-site>.netlify.app`.
4. Netlify issues the SSL certificate automatically.

## Option C — Vercel from GitHub (best once you keep editing the code)

1. Push this project to a GitHub repo.
2. On https://vercel.com → *Add New Project* → import the repo → **Root directory: `frontend`**.
3. Environment variable: `NEXT_PUBLIC_DEMO_MODE` = `true`. Deploy.
4. *Settings → Domains* → add `picassistclinic.in`, then add the DNS records Vercel shows (`A @ 76.76.21.21`, `CNAME www cname.vercel-dns.com`).

---

## What visitors get

- **picassistclinic.in** — the CareChat website, with **Pia** in the bottom-right corner answering questions about features, pricing,
  languages, setup and privacy (English and common Hinglish). "Book a demo" collects name, clinic, phone and city,
  then opens WhatsApp to **+91 79787 42766** with the details filled in. "Talk to a person" opens the same chat.
- **picassistclinic.in/login/?demo=1** — opens the demo clinic directly. Good link to send to prospects.
- Any …@demo.clinic login also opens the demo clinic.

To change the email, phone numbers or the WhatsApp number that gets leads, edit `frontend/src/lib/site.ts`.
To change Pia's answers, edit `frontend/src/lib/pia.ts`. Then rebuild:

```bash
cd frontend
npm install
NEXT_PUBLIC_DEMO_MODE=true STATIC_EXPORT=1 npm run build     # output in frontend/out/ — upload its contents
```

## Later: the real backend (when the first clinic signs up)

Host the Laravel API on a VPS or Laravel Forge/Cloud at e.g. `api.picassistclinic.in` (see README.md), then rebuild the site with:

```
NEXT_PUBLIC_API_URL=https://api.picassistclinic.in/api
NEXT_PUBLIC_PIA_API=https://api.picassistclinic.in/api
```

With that, Pia saves every demo request in the `leads` table (no WhatsApp step needed), and with `AI_ENABLED=true`
it answers free-form questions with AI, using only `backend/resources/pia/knowledge.md`.
