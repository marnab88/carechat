/**
 * Built-in demo clinic. Used when signed in with a …@demo.clinic account and the API
 * is not reachable (or NEXT_PUBLIC_DEMO_MODE=true). Mirrors the Laravel API responses
 * so every screen can be shown to a prospect without a server. State lives in memory.
 */
import type {
  Appointment, ApptStatus, ChatPreview, Conversation, Dashboard, Doctor, Message, Patient,
  QueueColumn, SessionAvailability, Settings, TrendPoint,
} from "./types";

const pad = (n: number) => String(n).padStart(2, "0");
const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addMin = (hhmm: string, m: number) => {
  const [h, mm] = hhmm.split(":").map(Number);
  const t = h * 60 + mm + m;
  return `${pad(Math.floor(t / 60))}:${pad(t % 60)}`;
};
const minsAgo = (m: number) => new Date(Date.now() - m * 60000).toISOString();

interface Store {
  doctors: Doctor[];
  patients: Patient[];
  appts: Appointment[];
  convs: Conversation[];
  msgs: Record<number, Message[]>;
  trend: TrendPoint[];
  settings: Settings;
  seq: number;
}

let store: Store | null = null;

function build(): Store {
  const today = iso(new Date());
  const doctors: Doctor[] = [
    ["Dr. Ananya Mishra", "General Physician", 500, "#10b981", "token", "General Medicine"],
    ["Dr. Rohan Patnaik", "Paediatrician", 600, "#6366f1", "slot", "Paediatrics"],
    ["Dr. Sneha Das", "Dental Surgeon", 400, "#f59e0b", "slot", "Dental"],
    ["Dr. Vikram Rao", "Dermatologist", 700, "#ec4899", "slot", "Dermatology"],
    ["Dr. Priya Sahoo", "Gynaecologist", 800, "#0ea5e9", "token", "Gynaecology"],
  ].map(([name, speciality, fee, color, mode, dept], i) => ({
    id: i + 1, name: name as string, speciality: speciality as string, fee: fee as number, followup_fee: (fee as number) / 2,
    followup_days: 7, avg_consult_min: 8, running_late_min: 0, color: color as string, is_active: true,
    department: { id: i + 1, name: dept as string },
    sessions: [1, 2, 3, 4, 5, 6].flatMap((w) => [
      { id: (i + 1) * 100 + w * 2, doctor_id: i + 1, weekday: w, start_time: "10:00", end_time: "13:30", mode: mode as "slot" | "token", slot_minutes: 10, max_tokens: mode === "token" ? 30 : null, online_quota: mode === "token" ? 20 : null },
      ...(w !== 6 ? [{ id: (i + 1) * 100 + w * 2 + 1, doctor_id: i + 1, weekday: w, start_time: "17:00", end_time: "20:30", mode: mode as "slot" | "token", slot_minutes: 10, max_tokens: mode === "token" ? 30 : null, online_quota: mode === "token" ? 20 : null }] : []),
    ]).concat([{ id: (i + 1) * 100, doctor_id: i + 1, weekday: 0, start_time: "09:00", end_time: "21:00", mode: mode as "slot" | "token", slot_minutes: 10, max_tokens: mode === "token" ? 60 : null, online_quota: null }]),
  }));

  const people: [string, number, string][] = [
    ["Ramesh Kumar", 52, "male"], ["Sunita Behera", 34, "female"], ["Aarav Nayak", 6, "male"], ["Pooja Sharma", 28, "female"],
    ["Manoj Swain", 61, "male"], ["Kavya Reddy", 24, "female"], ["Imran Khan", 45, "male"], ["Lipika Mohapatra", 39, "female"],
    ["Deepak Jena", 30, "male"], ["Ishita Pradhan", 4, "female"], ["Sanjay Rout", 48, "male"], ["Meera Iyer", 57, "female"],
    ["Harish Panda", 66, "male"], ["Neha Gupta", 31, "female"], ["Subhashree Dash", 26, "female"], ["Arjun Singh", 37, "male"],
    ["Bhavna Tripathy", 43, "female"], ["Rahul Verma", 29, "male"], ["Ankita Sethi", 33, "female"], ["Gopal Biswal", 70, "male"],
  ];
  const patients: Patient[] = people.map(([name, age, gender], i) => ({
    id: i + 1, name, age, gender, relation: "self", contact_id: i + 1,
    contact: { id: i + 1, phone: `9198${String(61000000 + i * 7919).padStart(8, "0")}`, opt_in_status: "opted_in", no_show_count: i % 7 === 3 ? 1 : 0 },
    visits: (i * 3) % 7, last_visit: i % 3 ? today : null,
  }));

  const reasons = ["Fever since 2 days", "BP check-up", "Child vaccination", "Tooth pain", "Skin rash", "Follow up", "Cough and cold", "Routine check-up"];
  const statuses: ApptStatus[] = ["done", "done", "done", "in_consult", "arrived", "arrived", "confirmed", "booked", "booked", "booked"];
  let id = 1;
  const appts: Appointment[] = [];
  doctors.forEach((d, di) => {
    statuses.forEach((status, k) => {
      const p = patients[(di * 4 + k) % patients.length];
      const mode = d.sessions![0].mode;
      appts.push({
        id: id++, booking_code: `SUN${4800 + id * 7}`, doctor_id: d.id, patient_id: p.id, date: today,
        slot_time: mode === "slot" ? addMin("10:00", 10 * k) : null, token_no: k + 1, status,
        source: k % 4 === 2 ? "walk_in" : "whatsapp", reason: reasons[(di + k) % reasons.length], fee: d.fee,
        payment_status: k % 3 === 0 ? "paid" : "none", arrived_at: ["arrived", "in_consult", "done"].includes(status) ? minsAgo(60 - k * 5) : null,
        doctor: { id: d.id, name: d.name, color: d.color, speciality: d.speciality }, patient: p,
      });
    });
  });

  const trend: TrendPoint[] = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (13 - i));
    const wa = 11 + ((i * 7) % 9) + Math.round(i / 2);
    return { date: iso(d), whatsapp: i === 13 ? 38 : wa, other: 5 + ((i * 5) % 6), no_show: i < 5 ? 4 - (i % 2) : 1 + (i % 2) };
  });

  const chat = (lines: [("in" | "out"), string, string?][], startMin: number): Message[] =>
    lines.map((l, j) => ({
      id: startMin * 100 + j, direction: l[0], sender: l[0] === "in" ? "patient" : "ai", type: l[2] ? "audio" : "text",
      body: l[1], transcript: l[2] ?? null, status: "read", created_at: minsAgo(startMin + lines.length - j),
    }));

  const scripts: { p: number; mode: "ai" | "human"; reason: string | null; lines: [("in" | "out"), string, string?][] }[] = [
    { p: 2, mode: "ai", reason: null, lines: [
      ["in", "Hi, I need appointment for fever"],
      ["out", "Hello Sunita! 👋 I'm Asha, the virtual assistant of *Sunrise Multispeciality Clinic*. Who is the appointment for?"],
      ["in", "Sunita Behera"],
      ["out", "📅 Choose a date for *Dr. Ananya Mishra*: Today · Tomorrow · Mon"],
      ["in", "Today"],
      ["out", "✅ *Appointment confirmed*\n👤 Sunita Behera\n🩺 Dr. Ananya Mishra\n📅 Today · Token 7\n🔖 Booking ID SUN4821"],
    ] },
    { p: 7, mode: "human", reason: "medical_question", lines: [
      ["in", "Doctor ne jo dawai di thi usse chakkar aa raha hai, kya karu?"],
      ["out", "🙋 Connecting you to our team. A staff member will reply here shortly."],
    ] },
    { p: 3, mode: "ai", reason: null, lines: [
      ["in", "🎤 Voice note", "Mere bete ka vaccination karwana hai kal subah"],
      ["out", "Sure! Dr. Rohan Patnaik (Paediatrician) has slots tomorrow morning. Please choose a time 👇"],
      ["in", "10:30 AM"],
      ["out", "✅ *Appointment confirmed* — Aarav Nayak with Dr. Rohan Patnaik, tomorrow at 10:30 AM."],
    ] },
    { p: 4, mode: "ai", reason: null, lines: [
      ["in", "STATUS"],
      ["out", "🎟 Pooja Sharma — Token *8* with Dr. Ananya Mishra\nNow serving token 4. 3 ahead · approx. *24 min*"],
    ] },
    { p: 12, mode: "human", reason: "complaint", lines: [
      ["in", "I waited 1 hour yesterday, very bad experience"],
      ["out", "🙋 Connecting you to our team. A staff member will reply here shortly."],
    ] },
    { p: 9, mode: "ai", reason: null, lines: [
      ["in", "What are your timings on Sunday?"],
      ["out", "On Sunday we run a limited OPD from 9 AM to 9 PM. Would you like to book a slot? 😊"],
    ] },
  ];
  const convs: Conversation[] = [];
  const msgs: Record<number, Message[]> = {};
  scripts.forEach((s, i) => {
    const p = patients[s.p - 1];
    const cid = i + 1;
    msgs[cid] = chat(s.lines, 5 + i * 11);
    convs.push({
      id: cid, mode: s.mode, handoff_reason: s.reason, unread_count: s.mode === "human" ? 1 : 0,
      last_message_at: minsAgo(4 + i * 11), contact: { ...p.contact!, name: p.name, patients: [p] },
    });
  });

  const settings: Settings = {
    clinic: { id: 1, name: "Sunrise Multispeciality Clinic", type: "polyclinic", phone: "+91 98765 43210", email: "hello@sunriseclinic.in", address: "Plot 21, Saheed Nagar, Bhubaneswar, Odisha 751007", maps_url: "https://maps.google.com/?q=Saheed+Nagar+Bhubaneswar", languages: ["en", "hi", "or"], plan: "clinic", trial_ends_at: null },
    whatsapp: { connected: true, display_number: "+91 98765 43210", waba_id: "1029384756" },
    settings: {
      advance_fee_enabled: false, advance_fee_amount: 100, slot_hold_minutes: 5, cancel_cutoff_minutes: 60,
      reminder_hours_before: 24, second_nudge_hours_before: 2, near_turn_patients_ahead: 3,
      no_show_requires_prepay_after: 2, booking_window_days: 14, owner_numbers: ["919876543210"],
      handoff_hours: ["09:00", "21:00"], ai_persona_name: "Asha", review_link: "https://g.page/r/demo-review",
    },
    departments: doctors.map((d) => ({ id: d.id, name: d.department!.name, keywords: [] })),
    kb: [
      { id: 1, question: "What are the clinic timings?", answer: "Mon–Fri 10:00 AM–1:30 PM and 5:00–8:30 PM; Saturday 10:00 AM–1:30 PM; Sunday 9 AM–9 PM (limited OPD).", category: "Timings" },
      { id: 2, question: "Where is the clinic?", answer: "Plot 21, Saheed Nagar, Bhubaneswar — opposite Ram Mandir lane. Free parking.", category: "Location" },
      { id: 3, question: "Do you accept insurance / cashless?", answer: "Cashless for Star Health, HDFC Ergo and Niva Bupa for day-care procedures. OPD is paid at the clinic.", category: "Billing" },
      { id: 4, question: "Is follow-up free?", answer: "Follow-up with the same doctor within 7 days is half the consultation fee.", category: "Billing" },
    ],
    staff: [
      { id: 1, name: "Arnab Mohanty", email: "owner@demo.clinic", phone: null, role: "owner", last_login_at: minsAgo(2) },
      { id: 2, name: "Rekha (Front desk)", email: "reception@demo.clinic", phone: null, role: "reception", last_login_at: minsAgo(30) },
      { id: 3, name: "Dr. Ananya Mishra", email: "doctor@demo.clinic", phone: null, role: "doctor", last_login_at: minsAgo(90) },
    ],
  };

  return { doctors, patients, appts, convs, msgs, trend, settings, seq: 1000 };
}

function s(): Store {
  if (!store) store = build();
  return store;
}

const WAITING: ApptStatus[] = ["booked", "confirmed", "arrived"];

function ordered(doctorId: number): Appointment[] {
  const today = iso(new Date());
  return s().appts
    .filter((a) => a.doctor_id === doctorId && a.date === today && !["cancelled", "held"].includes(a.status))
    .sort((a, b) => (a.status === "arrived" ? 0 : 1) - (b.status === "arrived" ? 0 : 1) || (a.slot_time ?? "").localeCompare(b.slot_time ?? "") || (a.token_no ?? 0) - (b.token_no ?? 0));
}

function board(): QueueColumn[] {
  return s().doctors.map((d) => {
    const list = ordered(d.id);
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

function dashboard(): Dashboard {
  const st = s();
  const today = st.appts.filter((a) => a.date === iso(new Date()));
  const live = today.filter((a) => a.status !== "cancelled");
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
      whatsapp_bookings: 38,
      collections: today.filter((a) => a.payment_status === "paid").reduce((n, a) => n + a.fee, 0),
      chats: 61,
      ai_replies: 214,
      needs_human: st.convs.filter((c) => c.mode === "human" && c.unread_count > 0).length,
      new_patients: 9,
      by_doctor: st.doctors.map((d) => ({ id: d.id, name: d.name, color: d.color, total: live.filter((a) => a.doctor_id === d.id).length, done: today.filter((a) => a.doctor_id === d.id && a.status === "done").length })),
    },
    trend: st.trend,
    recent_chats: st.convs.slice().sort((a, b) => (b.last_message_at ?? "").localeCompare(a.last_message_at ?? "")).map<ChatPreview>((c) => ({
      id: c.id, name: c.contact.name ?? `+${c.contact.phone}`, mode: c.mode, handoff_reason: c.handoff_reason, unread: c.unread_count,
      last: st.msgs[c.id]?.at(-1)?.body ?? null, at: c.last_message_at,
    })),
  };
}

function availability(doctorId: number, date: string): SessionAvailability[] {
  const d = s().doctors.find((x) => x.id === doctorId)!;
  const wd = new Date(date + "T00:00:00").getDay();
  const now = new Date();
  const isToday = date === iso(now);
  const nowHm = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  return (d.sessions ?? []).filter((x) => x.weekday === wd).map((x) => {
    const taken = s().appts.filter((a) => a.doctor_id === d.id && a.date === date && a.status !== "cancelled");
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

const delay = (ms = 220) => new Promise((r) => setTimeout(r, ms));

export async function demoRequest<T>(path: string, method: string, body?: unknown): Promise<T> {
  await delay();
  const st = s();
  const url = new URL(path, "http://demo");
  const p = url.pathname;
  const q = url.searchParams;
  const b = (body ?? {}) as Record<string, unknown>;
  let m: RegExpMatchArray | null;

  const out = (v: unknown) => v as T;

  if (p === "/dashboard") return out(dashboard());
  if (p === "/queue") return out(board());

  if ((m = p.match(/^\/queue\/doctors\/(\d+)\/next$/))) {
    const docId = Number(m[1]);
    const list = ordered(docId);
    const cur = list.find((a) => a.status === "in_consult");
    if (cur) cur.status = "done";
    const next = list.find((a) => a.status === "arrived");
    if (next) next.status = "in_consult";
    return out({ called: next ?? null });
  }
  if ((m = p.match(/^\/queue\/appointments\/(\d+)\/(arrive|no-show|complete)$/))) {
    const a = st.appts.find((x) => x.id === Number(m![1]))!;
    a.status = m[2] === "arrive" ? "arrived" : m[2] === "no-show" ? "no_show" : "done";
    if (m[2] === "arrive") a.arrived_at = new Date().toISOString();
    return out(a);
  }

  if (p === "/appointments" && method === "GET") {
    const date = q.get("date") ?? iso(new Date());
    let rows = st.appts.filter((a) => a.date === date);
    if (q.get("doctor_id")) rows = rows.filter((a) => a.doctor_id === Number(q.get("doctor_id")));
    if (q.get("status")) rows = rows.filter((a) => a.status === q.get("status"));
    const term = q.get("search")?.toLowerCase();
    if (term) rows = rows.filter((a) => a.patient?.name.toLowerCase().includes(term) || a.booking_code.toLowerCase().includes(term) || a.patient?.contact?.phone.includes(term));
    rows = rows.sort((a, b) => a.doctor_id - b.doctor_id || (a.token_no ?? 0) - (b.token_no ?? 0));
    return out({ data: rows, total: rows.length, current_page: 1, last_page: 1 });
  }
  if (p === "/appointments" && method === "POST") {
    const d = st.doctors.find((x) => x.id === Number(b.doctor_id))!;
    const pid = ++st.seq;
    const patient: Patient = { id: pid, name: String(b.name), age: b.age ? Number(b.age) : null, gender: (b.gender as string) ?? null, contact: b.phone ? { id: pid, phone: String(b.phone) } : null, visits: 0 };
    st.patients.unshift(patient);
    const sess = availability(d.id, String(b.date)).find((x) => x.session_id === Number(b.session_id));
    const walkIn = b.source === "walk_in";
    const a: Appointment = {
      id: ++st.seq, booking_code: `SUN${st.seq}`, doctor_id: d.id, patient_id: pid, date: String(b.date),
      slot_time: (b.slot_time as string) ?? null, token_no: sess?.next_token ?? Math.max(0, ...ordered(d.id).map((x) => x.token_no ?? 0)) + 1,
      status: walkIn ? "arrived" : "booked", source: walkIn ? "walk_in" : "reception", reason: (b.reason as string) ?? null,
      fee: d.fee, payment_status: "none", arrived_at: walkIn ? new Date().toISOString() : null,
      doctor: { id: d.id, name: d.name, color: d.color, speciality: d.speciality }, patient,
    };
    st.appts.push(a);
    return out(a);
  }
  if ((m = p.match(/^\/appointments\/(\d+)\/cancel$/))) {
    const a = st.appts.find((x) => x.id === Number(m![1]))!;
    a.status = "cancelled";
    return out(a);
  }

  if (p === "/doctors") return out(st.doctors);
  if ((m = p.match(/^\/doctors\/(\d+)\/availability$/))) {
    const id = Number(m[1]);
    if (q.get("date")) return out({ date: q.get("date"), sessions: availability(id, q.get("date")!) });
    const dates = Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return iso(d); })
      .map((date, i) => ({ date, label: i === 0 ? "Today" : i === 1 ? "Tomorrow" : new Date(date).toDateString().slice(0, 10), free: availability(id, date).length }))
      .filter((x) => x.free > 0);
    return out({ dates });
  }
  if ((m = p.match(/^\/doctors\/(\d+)\/delay$/))) {
    const d = st.doctors.find((x) => x.id === Number(m![1]))!;
    d.running_late_min = Number(b.minutes ?? 0);
    return out({ informed: ordered(d.id).filter((a) => ["booked", "confirmed"].includes(a.status)).length });
  }
  if ((m = p.match(/^\/doctors\/(\d+)\/leave$/))) {
    return out({ informed: 6 });
  }

  if (p === "/patients") {
    const term = q.get("search")?.toLowerCase();
    const rows = term ? st.patients.filter((x) => x.name.toLowerCase().includes(term) || x.contact?.phone.includes(term)) : st.patients;
    return out({ data: rows, total: rows.length, current_page: 1, last_page: 1 });
  }

  if (p === "/inbox") {
    let rows = st.convs.map((c) => ({ ...c, messages: st.msgs[c.id]?.slice(-1) ?? [] }));
    const f = q.get("filter");
    if (f === "human") rows = rows.filter((c) => c.mode === "human");
    if (f === "ai") rows = rows.filter((c) => c.mode === "ai");
    if (f === "unread") rows = rows.filter((c) => c.unread_count > 0);
    rows.sort((a, b) => (Number(b.mode === "human" && b.unread_count > 0) - Number(a.mode === "human" && a.unread_count > 0)) || (b.last_message_at ?? "").localeCompare(a.last_message_at ?? ""));
    return out({ data: rows, total: rows.length, current_page: 1, last_page: 1 });
  }
  if ((m = p.match(/^\/inbox\/(\d+)$/))) {
    const c = st.convs.find((x) => x.id === Number(m![1]))!;
    c.unread_count = 0;
    return out({ conversation: c, messages: st.msgs[c.id] ?? [], window_open: true });
  }
  if ((m = p.match(/^\/inbox\/(\d+)\/(reply|handback|takeover)$/))) {
    const c = st.convs.find((x) => x.id === Number(m![1]))!;
    if (m[2] === "reply") {
      const msg: Message = { id: ++st.seq, direction: "out", sender: "staff", type: "text", body: String(b.body), transcript: null, status: "sent", created_at: new Date().toISOString(), user: { id: 2, name: "You" } };
      (st.msgs[c.id] ??= []).push(msg);
      c.mode = "human";
      c.last_message_at = msg.created_at;
      return out(msg);
    }
    c.mode = m[2] === "handback" ? "ai" : "human";
    if (m[2] === "handback") c.handoff_reason = null;
    return out(c);
  }

  if (p === "/settings" && method === "GET") return out(st.settings);
  if (p === "/settings" && method === "PUT") {
    const nb = b as { clinic?: Partial<Settings["clinic"]>; settings?: Record<string, unknown> };
    st.settings.clinic = { ...st.settings.clinic, ...(nb.clinic ?? {}) };
    st.settings.settings = { ...st.settings.settings, ...(nb.settings ?? {}) };
    return out(st.settings);
  }

  throw new Error(`Demo mode: ${method} ${p} is not available`);
}
