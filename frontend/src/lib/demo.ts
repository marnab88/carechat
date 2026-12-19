/**
 * Browser workspace backend. Mirrors the Laravel API so every screen works with no server:
 *  - the built-in demo clinic "Sunrise" (tenant 1, …@demo.clinic accounts) — fresh on each reload
 *  - one workspace per clinic that signs up on this browser — saved in localStorage
 */
import { local } from "./local";
import type {
  Appointment, ApptStatus, ChatPreview, Conversation, Dashboard, Doctor, Message, Patient,
  QueueColumn, Session, SessionAvailability, Settings, TrendPoint,
} from "./types";

export const DEMO_TENANT_ID = 1;

const pad = (n: number) => String(n).padStart(2, "0");
const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addMin = (hhmm: string, m: number) => {
  const [h, mm] = hhmm.split(":").map(Number);
  const t = h * 60 + mm + m;
  return `${pad(Math.floor(t / 60))}:${pad(t % 60)}`;
};
const minsAgo = (m: number) => new Date(Date.now() - m * 60000).toISOString();
const COLORS = ["#10b981", "#6366f1", "#f59e0b", "#ec4899", "#0ea5e9", "#8b5cf6", "#ef4444", "#14b8a6"];

export interface DoctorInput {
  name: string;
  speciality: string;
  fee: number;
  mode: "slot" | "token";
  days: number[];                      // 0 = Sunday … 6 = Saturday
  morning: [string, string] | null;    // ["10:00", "13:30"]
  evening: [string, string] | null;
  slot_minutes?: number;
}

export interface ClinicSeed {
  clinic: Settings["clinic"];
  whatsapp: string | null;
  doctors: DoctorInput[];
  samples: boolean;
}

interface Store {
  doctors: Doctor[];
  patients: Patient[];
  appts: Appointment[];
  convs: Conversation[];
  msgs: Record<number, Message[]>;
  trend: TrendPoint[];
  settings: Settings;
  seq: number;
  /** ISO date the sample "today" was generated for; samples roll forward on a new day */
  day?: string;
}

const DEFAULT_SETTINGS: Record<string, unknown> = {
  advance_fee_enabled: false, advance_fee_amount: 100, slot_hold_minutes: 5, cancel_cutoff_minutes: 60,
  reminder_hours_before: 24, second_nudge_hours_before: 2, near_turn_patients_ahead: 3,
  no_show_requires_prepay_after: 2, booking_window_days: 14, owner_numbers: [],
  handoff_hours: ["09:00", "21:00"], ai_persona_name: "Asha", review_link: null,
};

function makeDoctor(d: DoctorInput, id: number): Doctor {
  const sessions: Session[] = [];
  let sid = id * 100;
  for (const w of d.days) {
    for (const range of [d.morning, d.evening]) {
      if (!range) continue;
      sessions.push({
        id: ++sid, doctor_id: id, weekday: w, start_time: range[0], end_time: range[1], mode: d.mode,
        slot_minutes: d.slot_minutes ?? 10, max_tokens: d.mode === "token" ? 30 : null, online_quota: d.mode === "token" ? 20 : null,
      });
    }
  }
  return {
    id, name: d.name, speciality: d.speciality, fee: d.fee, followup_fee: Math.round(d.fee / 2), followup_days: 7,
    avg_consult_min: 8, running_late_min: 0, color: COLORS[(id - 1) % COLORS.length], is_active: true,
    department: { id, name: d.speciality }, sessions,
  };
}

export function doctorToInput(d: Doctor): DoctorInput {
  const s = d.sessions ?? [];
  const morning = s.find((x) => x.start_time < "14:00");
  const evening = s.find((x) => x.start_time >= "14:00");
  return {
    name: d.name, speciality: d.speciality ?? "", fee: d.fee, mode: s[0]?.mode ?? "slot",
    days: [...new Set(s.map((x) => x.weekday))].sort(),
    morning: morning ? [morning.start_time, morning.end_time] : null,
    evening: evening ? [evening.start_time, evening.end_time] : null,
    slot_minutes: s[0]?.slot_minutes ?? 10,
  };
}

const PEOPLE: [string, number, string][] = [
  ["Ramesh Kumar", 52, "male"], ["Sunita Behera", 34, "female"], ["Aarav Nayak", 6, "male"], ["Pooja Sharma", 28, "female"],
  ["Manoj Swain", 61, "male"], ["Kavya Reddy", 24, "female"], ["Imran Khan", 45, "male"], ["Lipika Mohapatra", 39, "female"],
  ["Deepak Jena", 30, "male"], ["Ishita Pradhan", 4, "female"], ["Sanjay Rout", 48, "male"], ["Meera Iyer", 57, "female"],
  ["Harish Panda", 66, "male"], ["Neha Gupta", 31, "female"], ["Subhashree Dash", 26, "female"], ["Arjun Singh", 37, "male"],
  ["Bhavna Tripathy", 43, "female"], ["Rahul Verma", 29, "male"], ["Ankita Sethi", 33, "female"], ["Gopal Biswal", 70, "male"],
];
const REASONS = ["Fever since 2 days", "BP check-up", "Child vaccination", "Tooth pain", "Skin rash", "Follow up", "Cough and cold", "Routine check-up"];

function samplePatients(): Patient[] {
  const today = iso(new Date());
  return PEOPLE.map(([name, age, gender], i) => ({
    id: i + 1, name, age, gender, relation: "self", contact_id: i + 1,
    contact: { id: i + 1, phone: `9198${String(61000000 + i * 7919).padStart(8, "0")}`, opt_in_status: "opted_in", no_show_count: i % 7 === 3 ? 1 : 0 },
    visits: (i * 3) % 7, last_visit: i % 3 ? today : null,
  }));
}

/** Today's queue for each doctor that works today. */
function sampleAppointments(doctors: Doctor[], patients: Patient[], startId: number): Appointment[] {
  const today = iso(new Date());
  const wd = new Date().getDay();
  const statuses: ApptStatus[] = ["done", "done", "done", "in_consult", "arrived", "arrived", "confirmed", "booked", "booked", "booked"];
  const out: Appointment[] = [];
  let id = startId;
  doctors.forEach((d, di) => {
    const sess = (d.sessions ?? []).filter((s) => s.weekday === wd).sort((a, b) => a.start_time.localeCompare(b.start_time))[0]
      ?? (d.sessions ?? [])[0];
    if (!sess) return;
    statuses.forEach((status, k) => {
      const p = patients[(di * 4 + k) % patients.length];
      id++;
      out.push({
        id, booking_code: `CC${4800 + id * 7}`, doctor_id: d.id, patient_id: p.id, date: today,
        slot_time: sess.mode === "slot" ? addMin(sess.start_time, sess.slot_minutes * k) : null, token_no: k + 1, status,
        source: k % 4 === 2 ? "walk_in" : "whatsapp", reason: REASONS[(di + k) % REASONS.length], fee: d.fee,
        payment_status: k % 3 === 0 ? "paid" : "none", arrived_at: ["arrived", "in_consult", "done"].includes(status) ? minsAgo(60 - k * 5) : null,
        doctor: { id: d.id, name: d.name, color: d.color, speciality: d.speciality }, patient: p,
      });
    });
  });
  return out;
}

function sampleTrend(scale: number): TrendPoint[] {
  return Array.from({ length: 14 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (13 - i));
    const wa = Math.round((11 + ((i * 7) % 9) + i / 2) * scale);
    return { date: iso(d), whatsapp: wa, other: Math.round((5 + ((i * 5) % 6)) * scale), no_show: Math.round((i < 5 ? 4 - (i % 2) : 1 + (i % 2)) * scale) };
  });
}

function emptyTrend(): TrendPoint[] {
  return Array.from({ length: 14 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (13 - i));
    return { date: iso(d), whatsapp: 0, other: 0, no_show: 0 };
  });
}

function sampleChats(patients: Patient[], doctors: Doctor[], clinicName: string) {
  const d0 = doctors[0]?.name ?? "the doctor";
  const d1 = doctors[1]?.name ?? d0;
  const scripts: { p: number; mode: "ai" | "human"; reason: string | null; lines: [("in" | "out"), string, string?][] }[] = [
    { p: 2, mode: "ai", reason: null, lines: [
      ["in", "Hi, I need appointment for fever"],
      ["out", `Hello Sunita! 👋 I'm Asha, the virtual assistant of *${clinicName}*. Who is the appointment for?`],
      ["in", "Sunita Behera"],
      ["out", `📅 Choose a date for *${d0}*: Today · Tomorrow · Mon`],
      ["in", "Today"],
      ["out", `✅ *Appointment confirmed*\n👤 Sunita Behera\n🩺 ${d0}\n📅 Today · Token 7\n🔖 Booking ID CC4821`],
    ] },
    { p: 7, mode: "human", reason: "medical_question", lines: [
      ["in", "Doctor ne jo dawai di thi usse chakkar aa raha hai, kya karu?"],
      ["out", "🙋 Connecting you to our team. A staff member will reply here shortly."],
    ] },
    { p: 3, mode: "ai", reason: null, lines: [
      ["in", "🎤 Voice note", "Mere bete ka checkup karwana hai kal subah"],
      ["out", `Sure! ${d1} has slots tomorrow morning. Please choose a time 👇`],
      ["in", "10:30 AM"],
      ["out", `✅ *Appointment confirmed* — Aarav Nayak with ${d1}, tomorrow at 10:30 AM.`],
    ] },
    { p: 4, mode: "ai", reason: null, lines: [
      ["in", "STATUS"],
      ["out", `🎟 Pooja Sharma — Token *8* with ${d0}\nNow serving token 4. 3 ahead · approx. *24 min*`],
    ] },
    { p: 12, mode: "human", reason: "complaint", lines: [
      ["in", "I waited 1 hour yesterday, very bad experience"],
      ["out", "🙋 Connecting you to our team. A staff member will reply here shortly."],
    ] },
    { p: 9, mode: "ai", reason: null, lines: [
      ["in", "What are your timings on Sunday?"],
      ["out", "Please check our timings in the clinic info. Would you like to book a slot? 😊"],
    ] },
  ];
  const convs: Conversation[] = [];
  const msgs: Record<number, Message[]> = {};
  scripts.forEach((s, i) => {
    const p = patients[s.p - 1];
    const cid = i + 1;
    msgs[cid] = s.lines.map((l, j) => ({
      id: (5 + i * 11) * 100 + j, direction: l[0], sender: l[0] === "in" ? "patient" : "ai", type: l[2] ? "audio" : "text",
      body: l[1], transcript: l[2] ?? null, status: "read", created_at: minsAgo(5 + i * 11 + s.lines.length - j),
    }));
    convs.push({
      id: cid, mode: s.mode, handoff_reason: s.reason, unread_count: s.mode === "human" ? 1 : 0,
      last_message_at: minsAgo(4 + i * 11), contact: { ...p.contact!, name: p.name, patients: [p] },
    });
  });
  return { convs, msgs };
}

const KB_DEFAULT = (clinic: Settings["clinic"]) => [
  { id: 1, question: "Where is the clinic?", answer: clinic.address || "Add your address in Clinic settings.", category: "Location" },
  { id: 2, question: "How do I pay?", answer: "UPI, cards and cash at the desk.", category: "Billing" },
  { id: 3, question: "Is follow-up free?", answer: "Follow-up with the same doctor within 7 days is half the consultation fee.", category: "Billing" },
];

export function buildWorkspace(seed: ClinicSeed): Store {
  const doctors = seed.doctors.map((d, i) => makeDoctor(d, i + 1));
  const patients = seed.samples ? samplePatients() : [];
  const appts = seed.samples ? sampleAppointments(doctors, patients, 0) : [];
  const chats = seed.samples ? sampleChats(patients, doctors, seed.clinic.name) : { convs: [], msgs: {} };
  return {
    doctors, patients, appts, convs: chats.convs, msgs: chats.msgs,
    trend: seed.samples ? sampleTrend(Math.max(0.4, doctors.length / 5)) : emptyTrend(),
    settings: {
      clinic: seed.clinic,
      whatsapp: { connected: false, display_number: seed.whatsapp, waba_id: null },
      settings: { ...DEFAULT_SETTINGS, owner_numbers: seed.whatsapp ? [seed.whatsapp.replace(/\D/g, "")] : [] },
      departments: doctors.map((d) => ({ id: d.id, name: d.department!.name, keywords: [] })),
      kb: KB_DEFAULT(seed.clinic),
      staff: [],
    },
    seq: 1000,
    day: iso(new Date()),
  };
}

function sunrise(): Store {
  const ws = buildWorkspace({
    clinic: { id: DEMO_TENANT_ID, name: "Sunrise Multispeciality Clinic", type: "polyclinic", phone: "+91 98765 43210", email: "hello@sunriseclinic.in", address: "Plot 21, Saheed Nagar, Bhubaneswar, Odisha 751007", maps_url: "https://maps.google.com/?q=Saheed+Nagar+Bhubaneswar", languages: ["en", "hi", "or"], plan: "clinic", trial_ends_at: null },
    whatsapp: "+91 98765 43210",
    samples: true,
    doctors: [
      ["Dr. Ananya Mishra", "General Physician", 500, "token"], ["Dr. Rohan Patnaik", "Paediatrician", 600, "slot"],
      ["Dr. Sneha Das", "Dental Surgeon", 400, "slot"], ["Dr. Vikram Rao", "Dermatologist", 700, "slot"],
      ["Dr. Priya Sahoo", "Gynaecologist", 800, "token"],
    ].map(([name, speciality, fee, mode]) => ({
      name: name as string, speciality: speciality as string, fee: fee as number, mode: mode as "slot" | "token",
      days: [0, 1, 2, 3, 4, 5, 6], morning: ["10:00", "13:30"] as [string, string], evening: ["17:00", "20:30"] as [string, string],
    })),
  });
  ws.settings.whatsapp.connected = true;
  ws.settings.whatsapp.waba_id = "1029384756";
  ws.settings.kb = [
    { id: 1, question: "What are the clinic timings?", answer: "Every day 10:00 AM–1:30 PM and 5:00–8:30 PM.", category: "Timings" },
    { id: 2, question: "Where is the clinic?", answer: "Plot 21, Saheed Nagar, Bhubaneswar — opposite Ram Mandir lane. Free parking.", category: "Location" },
    { id: 3, question: "Do you accept insurance / cashless?", answer: "Cashless for Star Health, HDFC Ergo and Niva Bupa for day-care procedures. OPD is paid at the clinic.", category: "Billing" },
    { id: 4, question: "Is follow-up free?", answer: "Follow-up with the same doctor within 7 days is half the consultation fee.", category: "Billing" },
  ];
  ws.settings.settings.review_link = "https://g.page/r/demo-review";
  return ws;
}

// ---------------------------------------------------------------- workspace persistence

const cache = new Map<number, Store>();
const wsKey = (t: number) => `carechat_ws_${t}`;

export function saveWorkspace(tenantId: number, ws: Store) {
  cache.set(tenantId, ws);
  if (tenantId === DEMO_TENANT_ID) return;
  try { localStorage.setItem(wsKey(tenantId), JSON.stringify(ws)); } catch { /* quota or blocked */ }
}

/** Keep sample data feeling "live": move today's sample queue to the current date on a new day. */
function rollForward(ws: Store): Store {
  const today = iso(new Date());
  if (ws.day && ws.day !== today && ws.appts.some((a) => a.date === ws.day)) {
    ws.appts = ws.appts.filter((a) => a.date !== ws.day).concat(sampleAppointments(ws.doctors, ws.patients, ws.seq));
    ws.seq += 200;
    ws.trend = ws.trend.length ? sampleTrend(Math.max(0.4, ws.doctors.length / 5)) : ws.trend;
  }
  ws.day = today;
  return ws;
}

function ws(tenantId: number): Store {
  const hit = cache.get(tenantId);
  if (hit) return hit;
  let store: Store | null = null;
  if (tenantId === DEMO_TENANT_ID) {
    store = sunrise();
  } else {
    try {
      const raw = localStorage.getItem(wsKey(tenantId));
      const saved = raw ? (JSON.parse(raw) as Store) : null;
      // Only trust a saved workspace that has every list the screens read.
      if (saved && [saved.doctors, saved.patients, saved.appts, saved.convs, saved.trend].every(Array.isArray) && saved.settings?.clinic) {
        saved.msgs ??= {};
        saved.settings.kb ??= [];
        saved.settings.departments ??= [];
        store = rollForward(saved);
      }
    } catch { /* ignore */ }
    if (!store) {
      const t = local.getTenant(tenantId);
      store = buildWorkspace({
        clinic: { id: tenantId, name: t?.name ?? "My clinic", type: t?.type ?? "clinic", phone: t?.phone ?? null, email: t?.email ?? null, address: t?.address ?? null, maps_url: null, languages: ["en"], plan: "trial", trial_ends_at: t?.trialEndsAt ?? null },
        whatsapp: t?.whatsapp ?? null, doctors: [], samples: false,
      });
    }
  }
  cache.set(tenantId, store);
  return store;
}

// ---------------------------------------------------------------- queries

const WAITING: ApptStatus[] = ["booked", "confirmed", "arrived"];

function ordered(st: Store, doctorId: number): Appointment[] {
  const today = iso(new Date());
  return st.appts
    .filter((a) => a.doctor_id === doctorId && a.date === today && !["cancelled", "held"].includes(a.status))
    .sort((a, b) => (a.status === "arrived" ? 0 : 1) - (b.status === "arrived" ? 0 : 1) || (a.slot_time ?? "").localeCompare(b.slot_time ?? "") || (a.token_no ?? 0) - (b.token_no ?? 0));
}

function board(st: Store): QueueColumn[] {
  return st.doctors.filter((d) => d.is_active !== false).map((d) => {
    const list = ordered(st, d.id);
    return {
      doctor: { id: d.id, name: d.name, speciality: d.speciality, color: d.color, avg_consult_min: d.avg_consult_min, running_late_min: d.running_late_min },
      current: list.find((a) => a.status === "in_consult") ?? null,
      waiting: list.filter((a) => WAITING.includes(a.status)),
      done: list.filter((a) => a.status === "done").length,
      no_show: list.filter((a) => a.status === "no_show").length,
      total: list.length,
    };
  });
}

function dashboard(st: Store): Dashboard {
  const today = st.appts.filter((a) => a.date === iso(new Date()));
  const live = today.filter((a) => a.status !== "cancelled");
  const hasSamples = st.convs.length > 0;
  return {
    summary: {
      date: iso(new Date()),
      appointments: live.length,
      completed: today.filter((a) => a.status === "done").length,
      waiting: today.filter((a) => WAITING.includes(a.status)).length,
      in_consult: today.filter((a) => a.status === "in_consult").length,
      no_shows: today.filter((a) => a.status === "no_show").length,
      cancelled: today.filter((a) => a.status === "cancelled").length,
      walk_ins: today.filter((a) => a.source === "walk_in").length,
      whatsapp_bookings: today.filter((a) => a.source === "whatsapp").length,
      collections: today.filter((a) => a.payment_status === "paid").reduce((n, a) => n + a.fee, 0),
      chats: hasSamples ? Math.max(st.convs.length, live.length + 11) : st.convs.length,
      ai_replies: st.convs.reduce((n, c) => n + (st.msgs[c.id]?.filter((m) => m.sender === "ai").length ?? 0), 0) * (hasSamples ? 12 : 1),
      needs_human: st.convs.filter((c) => c.mode === "human" && c.unread_count > 0).length,
      new_patients: hasSamples ? 9 : 0,
      by_doctor: st.doctors.filter((d) => d.is_active !== false).map((d) => ({ id: d.id, name: d.name, color: d.color, total: live.filter((a) => a.doctor_id === d.id).length, done: today.filter((a) => a.doctor_id === d.id && a.status === "done").length })),
    },
    trend: st.trend,
    recent_chats: st.convs.slice().sort((a, b) => (b.last_message_at ?? "").localeCompare(a.last_message_at ?? "")).map<ChatPreview>((c) => ({
      id: c.id, name: c.contact.name ?? `+${c.contact.phone}`, mode: c.mode, handoff_reason: c.handoff_reason, unread: c.unread_count,
      last: st.msgs[c.id]?.at(-1)?.body ?? null, at: c.last_message_at,
    })),
  };
}

function availability(st: Store, doctorId: number, date: string): SessionAvailability[] {
  const d = st.doctors.find((x) => x.id === doctorId);
  if (!d) return [];
  const wd = new Date(date + "T00:00:00").getDay();
  const now = new Date();
  const isToday = date === iso(now);
  const nowHm = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  return (d.sessions ?? []).filter((x) => x.weekday === wd).map((x) => {
    const taken = st.appts.filter((a) => a.doctor_id === d.id && a.date === date && a.status !== "cancelled");
    const slots: string[] = [];
    if (x.mode === "slot") {
      for (let t = x.start_time; addMin(t, x.slot_minutes) <= x.end_time; t = addMin(t, x.slot_minutes)) {
        if (isToday && t <= nowHm) continue;
        if (!taken.some((a) => a.slot_time === t)) slots.push(t);
      }
    }
    const used = taken.filter((a) => a.source !== "walk_in").length;
    return {
      session_id: x.id, mode: x.mode, start: x.start_time, end: x.end_time,
      label: `${x.start_time}–${x.end_time}`,
      tokens_left: x.mode === "token" ? Math.max(0, (x.max_tokens ?? 30) - used) : null,
      next_token: x.mode === "token" ? Math.max(0, ...taken.map((a) => a.token_no ?? 0)) + 1 : null,
      slots,
    };
  }).filter((x) => (x.mode === "token" ? (isToday ? x.end > nowHm : true) : x.slots.length > 0));
}

function staffFor(tenantId: number): Settings["staff"] {
  if (tenantId === DEMO_TENANT_ID) {
    return [
      { id: 1, name: "Arnab Mohanty", email: "owner@demo.clinic", phone: null, role: "owner", last_login_at: minsAgo(2) },
      { id: 2, name: "Rekha (Front desk)", email: "reception@demo.clinic", phone: null, role: "reception", last_login_at: minsAgo(30) },
      { id: 3, name: "Dr. Ananya Mishra", email: "doctor@demo.clinic", phone: null, role: "doctor", last_login_at: minsAgo(90) },
    ];
  }
  return local.staff(tenantId).map((u) => ({ id: u.id, name: u.name, email: u.email, phone: u.phone, role: u.role, last_login_at: u.lastLoginAt }));
}

export class DemoError extends Error {
  constructor(message: string, public errors?: Record<string, string[]>) { super(message); }
}

// ---------------------------------------------------------------- request router

const delay = (ms = 180) => new Promise((r) => setTimeout(r, ms));

export async function demoRequest<T>(tenantId: number, path: string, method: string, body?: unknown): Promise<T> {
  await delay();
  const st = ws(tenantId);
  const url = new URL(path, "http://demo");
  const p = url.pathname;
  const q = url.searchParams;
  const b = (body ?? {}) as Record<string, unknown>;
  let m: RegExpMatchArray | null;
  const done = <V>(v: V, mutated = false) => {
    if (mutated) saveWorkspace(tenantId, st);
    return v as unknown as T;
  };

  if (p === "/dashboard") return done(dashboard(st));
  if (p === "/queue") return done(board(st));

  if ((m = p.match(/^\/queue\/doctors\/(\d+)\/next$/))) {
    const list = ordered(st, Number(m[1]));
    const cur = list.find((a) => a.status === "in_consult");
    if (cur) cur.status = "done";
    const next = list.find((a) => a.status === "arrived");
    if (next) next.status = "in_consult";
    return done({ called: next ?? null }, true);
  }
  if ((m = p.match(/^\/queue\/appointments\/(\d+)\/(arrive|no-show|complete)$/))) {
    const a = st.appts.find((x) => x.id === Number(m![1]));
    if (!a) throw new DemoError("Appointment not found.");
    a.status = m[2] === "arrive" ? "arrived" : m[2] === "no-show" ? "no_show" : "done";
    if (m[2] === "arrive") a.arrived_at = new Date().toISOString();
    return done(a, true);
  }

  if (p === "/appointments" && method === "GET") {
    const date = q.get("date") ?? iso(new Date());
    let rows = st.appts.filter((a) => a.date === date);
    if (q.get("doctor_id")) rows = rows.filter((a) => a.doctor_id === Number(q.get("doctor_id")));
    if (q.get("status")) rows = rows.filter((a) => a.status === q.get("status"));
    const term = q.get("search")?.toLowerCase();
    if (term) rows = rows.filter((a) => a.patient?.name.toLowerCase().includes(term) || a.booking_code.toLowerCase().includes(term) || a.patient?.contact?.phone.includes(term));
    rows = rows.slice().sort((a, b) => a.doctor_id - b.doctor_id || (a.token_no ?? 0) - (b.token_no ?? 0));
    return done({ data: rows, total: rows.length, current_page: 1, last_page: 1 });
  }
  if (p === "/appointments" && method === "POST") {
    const d = st.doctors.find((x) => x.id === Number(b.doctor_id));
    if (!d) throw new DemoError("Choose a doctor.");
    const sess = availability(st, d.id, String(b.date)).find((x) => x.session_id === Number(b.session_id));
    if (!sess) throw new DemoError("That time is no longer available.");
    if (sess.mode === "slot" && !sess.slots.includes(String(b.slot_time))) throw new DemoError("That time was just taken. Pick another.");
    const phone = b.phone ? String(b.phone).replace(/\D/g, "") : "";
    let patient = phone ? st.patients.find((x) => x.contact?.phone.endsWith(phone.slice(-10)) && x.name.toLowerCase() === String(b.name).trim().toLowerCase()) : undefined;
    if (!patient) {
      const pid = ++st.seq;
      patient = {
        id: pid, name: String(b.name).trim(), age: b.age ? Number(b.age) : null, gender: (b.gender as string) ?? null,
        contact: phone ? { id: pid, phone: phone.length === 10 ? `91${phone}` : phone, opt_in_status: "pending", no_show_count: 0 } : null, visits: 0, last_visit: null,
      };
      st.patients.unshift(patient);
    }
    const walkIn = b.source === "walk_in";
    const tokenNo = Math.max(0, ...st.appts.filter((x) => x.doctor_id === d.id && x.date === b.date && x.status !== "cancelled").map((x) => x.token_no ?? 0)) + 1;
    const a: Appointment = {
      id: ++st.seq, booking_code: `CC${st.seq}`, doctor_id: d.id, patient_id: patient.id, date: String(b.date),
      slot_time: (b.slot_time as string) ?? null, token_no: tokenNo,
      status: walkIn ? "arrived" : "booked", source: walkIn ? "walk_in" : "reception", reason: (b.reason as string) || null,
      fee: d.fee, payment_status: "none", arrived_at: walkIn ? new Date().toISOString() : null,
      doctor: { id: d.id, name: d.name, color: d.color, speciality: d.speciality }, patient,
    };
    st.appts.push(a);
    return done(a, true);
  }
  if ((m = p.match(/^\/appointments\/(\d+)\/cancel$/))) {
    const a = st.appts.find((x) => x.id === Number(m![1]));
    if (!a) throw new DemoError("Appointment not found.");
    a.status = "cancelled";
    return done(a, true);
  }

  if (p === "/doctors" && method === "GET") return done(st.doctors.filter((d) => d.is_active !== false));
  if (p === "/doctors" && method === "POST") {
    const input = b as unknown as DoctorInput;
    if (!input.name?.trim()) throw new DemoError("Enter the doctor's name.");
    const id = Math.max(0, ...st.doctors.map((d) => d.id)) + 1;
    const doc = makeDoctor(input, id);
    st.doctors.push(doc);
    st.settings.departments.push({ id, name: doc.speciality ?? "General", keywords: [] });
    return done(doc, true);
  }
  if ((m = p.match(/^\/doctors\/(\d+)$/)) && method === "PUT") {
    const i = st.doctors.findIndex((d) => d.id === Number(m![1]));
    if (i < 0) throw new DemoError("Doctor not found.");
    const updated = makeDoctor(b as unknown as DoctorInput, st.doctors[i].id);
    updated.color = st.doctors[i].color;
    st.doctors[i] = updated;
    st.appts.forEach((a) => { if (a.doctor_id === updated.id) a.doctor = { id: updated.id, name: updated.name, color: updated.color, speciality: updated.speciality }; });
    return done(updated, true);
  }
  if ((m = p.match(/^\/doctors\/(\d+)$/)) && method === "DELETE") {
    const d = st.doctors.find((x) => x.id === Number(m![1]));
    if (d) d.is_active = false;
    return done({ ok: true }, true);
  }
  if ((m = p.match(/^\/doctors\/(\d+)\/availability$/))) {
    const id = Number(m[1]);
    if (q.get("date")) return done({ date: q.get("date"), sessions: availability(st, id, q.get("date")!) });
    const dates = Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return iso(d); })
      .map((date, i) => ({ date, label: i === 0 ? "Today" : i === 1 ? "Tomorrow" : new Date(date).toDateString().slice(0, 10), free: availability(st, id, date).length }))
      .filter((x) => x.free > 0);
    return done({ dates });
  }
  if ((m = p.match(/^\/doctors\/(\d+)\/delay$/))) {
    const d = st.doctors.find((x) => x.id === Number(m![1]));
    if (!d) throw new DemoError("Doctor not found.");
    d.running_late_min = Number(b.minutes ?? 0);
    return done({ informed: ordered(st, d.id).filter((a) => ["booked", "confirmed"].includes(a.status)).length }, true);
  }
  if ((m = p.match(/^\/doctors\/(\d+)\/leave$/))) {
    const id = Number(m[1]);
    const affected = st.appts.filter((a) => a.doctor_id === id && a.date >= String(b.from) && a.date <= String(b.to) && ["booked", "confirmed", "held"].includes(a.status));
    affected.forEach((a) => { a.status = "cancelled"; });
    return done({ informed: affected.length }, true);
  }

  if (p === "/patients") {
    const term = q.get("search")?.toLowerCase();
    const rows = term ? st.patients.filter((x) => x.name.toLowerCase().includes(term) || x.contact?.phone.includes(term)) : st.patients;
    return done({ data: rows, total: rows.length, current_page: 1, last_page: 1 });
  }

  if (p === "/inbox") {
    let rows = st.convs.map((c) => ({ ...c, messages: st.msgs[c.id]?.slice(-1) ?? [] }));
    const f = q.get("filter");
    if (f === "human") rows = rows.filter((c) => c.mode === "human");
    if (f === "ai") rows = rows.filter((c) => c.mode === "ai");
    if (f === "unread") rows = rows.filter((c) => c.unread_count > 0);
    const term = q.get("search")?.toLowerCase();
    if (term) rows = rows.filter((c) => (c.contact.name ?? "").toLowerCase().includes(term) || c.contact.phone.includes(term));
    rows.sort((a, b) => (Number(b.mode === "human" && b.unread_count > 0) - Number(a.mode === "human" && a.unread_count > 0)) || (b.last_message_at ?? "").localeCompare(a.last_message_at ?? ""));
    return done({ data: rows, total: rows.length, current_page: 1, last_page: 1 });
  }
  if ((m = p.match(/^\/inbox\/(\d+)$/))) {
    const c = st.convs.find((x) => x.id === Number(m![1]));
    if (!c) throw new DemoError("Conversation not found.");
    c.unread_count = 0;
    return done({ conversation: c, messages: st.msgs[c.id] ?? [], window_open: true }, true);
  }
  if ((m = p.match(/^\/inbox\/(\d+)\/(reply|handback|takeover)$/))) {
    const c = st.convs.find((x) => x.id === Number(m![1]));
    if (!c) throw new DemoError("Conversation not found.");
    if (m[2] === "reply") {
      const msg: Message = { id: ++st.seq, direction: "out", sender: "staff", type: "text", body: String(b.body), transcript: null, status: "sent", created_at: new Date().toISOString(), user: { id: 0, name: "You" } };
      (st.msgs[c.id] ??= []).push(msg);
      c.mode = "human";
      c.last_message_at = msg.created_at;
      return done(msg, true);
    }
    c.mode = m[2] === "handback" ? "ai" : "human";
    if (m[2] === "handback") c.handoff_reason = null;
    return done(c, true);
  }

  if (p === "/settings" && method === "GET") return done({ ...st.settings, staff: staffFor(tenantId) });
  if (p === "/settings" && method === "PUT") {
    const nb = b as { clinic?: Partial<Settings["clinic"]>; settings?: Record<string, unknown> };
    st.settings.clinic = { ...st.settings.clinic, ...(nb.clinic ?? {}) };
    st.settings.settings = { ...st.settings.settings, ...(nb.settings ?? {}) };
    if (tenantId !== DEMO_TENANT_ID && nb.clinic) {
      local.updateTenant(tenantId, { name: st.settings.clinic.name, phone: st.settings.clinic.phone, email: st.settings.clinic.email, address: st.settings.clinic.address });
    }
    return done({ ...st.settings, staff: staffFor(tenantId) }, true);
  }
  if (p === "/settings/kb" && method === "POST") {
    if (!String(b.question ?? "").trim() || !String(b.answer ?? "").trim()) throw new DemoError("Fill in both the question and the answer.");
    const item = { id: b.id ? Number(b.id) : ++st.seq, question: String(b.question).trim(), answer: String(b.answer).trim(), category: (b.category as string) || null };
    const i = st.settings.kb.findIndex((k) => k.id === item.id);
    if (i >= 0) st.settings.kb[i] = item; else st.settings.kb.push(item);
    return done(item, true);
  }
  if ((m = p.match(/^\/settings\/kb\/(\d+)$/)) && method === "DELETE") {
    st.settings.kb = st.settings.kb.filter((k) => k.id !== Number(m![1]));
    return done({ ok: true }, true);
  }
  if (p === "/settings/staff" && method === "POST") {
    if (tenantId === DEMO_TENANT_ID) throw new DemoError("Inviting staff is turned off in the shared demo clinic. Create your own clinic account to try it.");
    const u = await local.addStaff(tenantId, { name: String(b.name), email: String(b.email), phone: (b.phone as string) || null, role: b.role as never, password: String(b.password) });
    return done({ id: u.id, name: u.name, email: u.email, role: u.role });
  }
  if ((m = p.match(/^\/settings\/staff\/(\d+)$/)) && method === "DELETE") {
    if (tenantId !== DEMO_TENANT_ID) local.removeStaff(tenantId, Number(m[1]));
    return done({ ok: true });
  }

  throw new DemoError(`This action isn't available yet (${method} ${p}).`);
}
