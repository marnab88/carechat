export type Role = "super_admin" | "owner" | "admin" | "reception" | "doctor" | "accounts";

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  doctor_id: number | null;
  phone?: string | null;
  created_at?: string | null;
  tenant: {
    id: number; name: string; slug: string; type: string; plan: string; wa_display_number: string | null;
    onboarded?: boolean; trial_ends_at?: string | null; city?: string | null;
  } | null;
}

export type ApptStatus =
  | "held" | "booked" | "confirmed" | "arrived" | "in_consult" | "done" | "no_show" | "cancelled";

export interface Session {
  id: number;
  doctor_id: number;
  weekday: number;
  start_time: string;
  end_time: string;
  mode: "slot" | "token";
  slot_minutes: number;
  max_tokens: number | null;
  online_quota: number | null;
}

export interface Doctor {
  id: number;
  name: string;
  speciality: string | null;
  qualification?: string | null;
  fee: number;
  followup_fee?: number;
  followup_days?: number;
  avg_consult_min: number;
  running_late_min: number;
  color: string | null;
  is_active?: boolean;
  department?: { id: number; name: string } | null;
  sessions?: Session[];
}

export interface Contact {
  id: number;
  phone: string;
  name?: string | null;
  opt_in_status?: string;
  no_show_count?: number;
}

export interface Patient {
  id: number;
  name: string;
  age: number | null;
  gender: string | null;
  relation?: string;
  contact_id?: number | null;
  contact?: Contact | null;
  visits?: number;
  last_visit?: string | null;
}

export interface Appointment {
  id: number;
  booking_code: string;
  doctor_id: number;
  patient_id: number;
  date: string;
  slot_time: string | null;
  token_no: number | null;
  status: ApptStatus;
  source: "whatsapp" | "walk_in" | "reception" | "website";
  reason: string | null;
  fee: number;
  payment_status: "none" | "pending" | "paid" | "refunded";
  arrived_at?: string | null;
  doctor?: Pick<Doctor, "id" | "name" | "color" | "speciality">;
  patient?: Patient;
}

export interface QueueColumn {
  doctor: Pick<Doctor, "id" | "name" | "speciality" | "color" | "avg_consult_min" | "running_late_min">;
  current: Appointment | null;
  waiting: Appointment[];
  done: number;
  no_show: number;
  total: number;
}

export interface Summary {
  date: string;
  appointments: number;
  completed: number;
  waiting: number;
  in_consult: number;
  no_shows: number;
  cancelled: number;
  walk_ins: number;
  whatsapp_bookings: number;
  collections: number;
  chats: number;
  ai_replies: number;
  needs_human: number;
  new_patients: number;
  by_doctor: { id: number; name: string; color: string | null; total: number; done: number }[];
}

export interface TrendPoint { date: string; whatsapp: number; other: number; no_show: number }

export interface ChatPreview {
  id: number;
  name: string;
  mode: "ai" | "human";
  handoff_reason: string | null;
  unread: number;
  last: string | null;
  at: string | null;
}

export interface Dashboard { summary: Summary; trend: TrendPoint[]; recent_chats: ChatPreview[] }

export interface Message {
  id: number;
  direction: "in" | "out";
  sender: "patient" | "ai" | "staff" | "system";
  type: string;
  body: string | null;
  transcript: string | null;
  status: string;
  created_at: string;
  user?: { id: number; name: string } | null;
}

export interface Conversation {
  id: number;
  mode: "ai" | "human";
  handoff_reason: string | null;
  unread_count: number;
  last_message_at: string | null;
  contact: Contact & { patients?: Patient[] };
  messages?: Message[];
}

export interface Paginated<T> { data: T[]; total: number; current_page: number; last_page: number }

export interface SessionAvailability {
  session_id: number;
  mode: "slot" | "token";
  start: string;
  end: string;
  label: string;
  tokens_left: number | null;
  next_token: number | null;
  slots: string[];
}

export interface Settings {
  clinic: { id: number; name: string; type: string; phone: string | null; email: string | null; address: string | null; maps_url: string | null; languages: string[] | null; plan: string; trial_ends_at: string | null };
  whatsapp: { connected: boolean; display_number: string | null; waba_id: string | null };
  settings: Record<string, unknown>;
  departments: { id: number; name: string; keywords: string[] | null }[];
  kb: { id: number; question: string; answer: string; category: string | null }[];
  staff: { id: number; name: string; email: string; phone: string | null; role: Role; last_login_at: string | null }[];
}
