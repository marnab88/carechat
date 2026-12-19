# CareChat — WhatsApp AI front desk for clinics & hospitals

Patients book, check their live token and pay on WhatsApp (text or voice note, in their own language).
Reception, doctors and owners work from a web app that updates live.

![Login](docs/login.png)

| Part | Stack | Folder |
|---|---|---|
| Web app | Next.js 15 (Node.js, React 19, TypeScript, Tailwind 4) | `frontend/` |
| API, WhatsApp bot, jobs | Laravel 12 (PHP 8.2+), Sanctum token auth | `backend/` |
| Database | PostgreSQL 16 | `docker-compose.yml` |

---

## Quick start (local)

**Requirements:** PHP 8.2+ with `pdo_pgsql`, Composer, Node.js 20+, PostgreSQL 16 (or Docker).

```bash
# 1. Database
docker compose up -d                      # or create DB "picclinic" (user picclinic / secret) yourself

# 2. API
cd backend
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate --seed                # creates the demo clinic
php artisan storage:link
php artisan serve                         # http://localhost:8000
# in two more terminals:
php artisan queue:work                    # processes WhatsApp messages
php artisan schedule:work                 # reminders, hold expiry, owner brief

# 3. Web app
cd ../frontend
cp .env.example .env.local
npm install
npm run dev                               # http://localhost:3000
```

**Demo logins** (password `Demo@1234`): `owner@demo.clinic`, `reception@demo.clinic`, `doctor@demo.clinic`.

### Public website, Pia and going live
`/` is the CareChat website for **picassistclinic.in**, with **Pia** (website assistant, `frontend/src/lib/pia.ts`)
answering visitors and capturing demo requests. See **DEPLOY.md** to put it live.

### Accounts
Sign up (`/signup`) creates a clinic on a 14-day trial, then a set-up wizard (`/onboarding`) adds clinic details,
doctors and timings. Sign in, forgot/reset password (6-digit code) and My account (profile, password, delete) all work.
- **No `NEXT_PUBLIC_API_URL` (e.g. the Vercel preview):** accounts and clinic data are saved in the visitor's browser
  (`frontend/src/lib/local.ts`, `demo.ts`); the reset code is shown on screen because there's no email server.
- **With the Laravel API:** the same screens use `POST /api/auth/register`, `/auth/forgot-password`, `/auth/reset-password`,
  `PUT /auth/profile`, `PUT /auth/password`, `DELETE /auth/account`, `POST /onboarding/complete`. Reset codes are emailed (configure `MAIL_*`).

### Sales demo without a server
The web app has a built-in demo clinic. Click **Open the demo clinic** on the login page — if the API isn't
reachable it opens a fully clickable demo (queue, call next, walk-ins, inbox replies, doctor delay, settings).
Set `NEXT_PUBLIC_DEMO_MODE=true` to always use it for demo accounts (e.g. a public demo on Vercel).

---

## What's built (MVP from the PRD)

**WhatsApp assistant** (`backend/app/Services/Ai/`)
- Consent notice before anything is stored (DPDP), `STOP` / `START` opt-out
- Emergency & self-harm words detected first → emergency numbers + chat handed to staff (`RedFlagDetector`)
- Button-driven booking that always works, even with AI off (`BookingFlow`): patient / family member → reason → doctor → date → time or token → confirmation
- Optional LLM layer (`LlmAgent`, any OpenAI-compatible API with tool calling): understands free text and
  Hinglish, answers FAQs only from the clinic's knowledge base, never gives medical advice, hands booking to `BookingFlow`
- Voice notes transcribed (`AI_TRANSCRIBE_MODEL`)
- My bookings, reschedule, cancel (with cut-off), live queue `STATUS`, clinic info, talk to staff
- Advance fee by UPI (Razorpay payment link) with 5-minute slot hold; auto prepay after repeated no-shows

**Scheduling & queue** (`SlotService`, `BookingService`, `QueueService`)
- Doctor sessions per weekday, slot or token mode, online quota vs walk-ins, leaves/holidays
- Row-locking against double booking; follow-up fee detection
- Live queue: arrived, call next, no-show, ETA learned from real consult times, "reach now" alerts

**Automations** (`routes/console.php`)
- 24 h confirm-to-keep reminder + 2 h nudge, expired-hold release, no-show follow-up, feedback request
- Doctor running late / on leave → every affected patient informed (`BroadcastService`)
- Owner's morning & evening WhatsApp brief (`owner:brief`)

**Web app** (`frontend/src/app/`)
- Login, Today dashboard, Live queue (token boards per doctor), Appointments, WhatsApp inbox
  (take over / hand back), Patients, Doctors & timings (mark leave), Clinic settings
- Role-based menu: owner/admin, reception, doctor

**Security**: Sanctum tokens, per-clinic data isolation enforced on every query and before route binding,
encrypted WhatsApp tokens, webhook signature checks (Meta + Razorpay), login rate limiting.

---

## Connecting WhatsApp (Meta Cloud API)

1. Create a Meta app with the WhatsApp product (or use your BSP). Get the **phone number ID** and a **permanent access token**.
2. Webhook URL: `https://YOUR-API/api/webhooks/whatsapp`, verify token = `WHATSAPP_VERIFY_TOKEN`, subscribe to `messages`.
3. Set `WHATSAPP_APP_SECRET`, `WHATSAPP_DRY_RUN=false`, and save the clinic's number via
   `POST /api/settings/whatsapp` (or set `WHATSAPP_DEFAULT_PHONE_NUMBER_ID` / `WHATSAPP_DEFAULT_ACCESS_TOKEN` for a single clinic).
4. Submit the templates in `database/seeders/DatabaseSeeder.php` (`booking_confirmed`, `appointment_reminder`, …) for approval
   in WhatsApp Manager under the **Utility** category. They're needed for messages sent more than 24 h after the patient's last message.

With `WHATSAPP_DRY_RUN=true` (default) outgoing messages are written to `storage/logs/laravel.log` instead of being sent.

**AI**: set `AI_ENABLED=true`, `AI_API_KEY`, `AI_MODEL`. **Payments**: set the `RAZORPAY_*` keys and point a Razorpay
webhook (`payment_link.paid`) to `/api/webhooks/razorpay`.

---

## Tests

```bash
cd backend && php artisan test      # needs the picclinic_test database (created by docker compose)
```
Covers double-booking protection, token capacity, queue order & ETA, cross-clinic isolation,
the WhatsApp consent → menu flow and red-flag detection.

## API overview

| Method & path | Purpose |
|---|---|
| `POST /api/auth/login` · `GET /api/auth/me` · `POST /api/auth/logout` | Staff sign-in (Bearer token) |
| `GET /api/dashboard` | Today's numbers, 14-day trend, recent chats |
| `GET /api/queue` · `POST /api/queue/doctors/{id}/next` · `POST /api/queue/appointments/{id}/arrive\|complete\|no-show` | Live queue |
| `GET/POST /api/appointments` · `POST /api/appointments/{id}/reschedule\|cancel` | Bookings (reception / walk-in) |
| `GET /api/doctors` · `GET /api/doctors/{id}/availability?date=` · `POST /api/doctors/{id}/delay\|leave` | Doctors & broadcasts |
| `GET /api/patients` · `POST /api/patients/{id}/documents` | Patients, send Rx / reports on WhatsApp |
| `GET /api/inbox` · `GET /api/inbox/{id}` · `POST /api/inbox/{id}/reply\|takeover\|handback` | Team inbox |
| `GET/PUT /api/settings` · `POST /api/settings/whatsapp\|kb\|staff` | Owner/admin settings |
| `GET/POST /api/webhooks/whatsapp` · `POST /api/webhooks/razorpay` | Webhooks |

## Next steps (V1.1 in the PRD)
Waitlist auto-refill, Google Calendar sync, recall campaigns UI, medication reminders, missed-call-to-WhatsApp,
multi-branch routing, Meta Embedded Signup button, WhatsApp-native payments (order_details), TV display page.
