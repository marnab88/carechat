/**
 * Browser-side account store, used when no API server is configured (NEXT_PUBLIC_API_URL unset),
 * e.g. the showcase on Vercel. Accounts, clinics and reset codes live in this browser's localStorage.
 * Passwords are stored only as salted SHA-256 hashes. When the Laravel API is configured,
 * the same screens call the API instead (see api.ts).
 */
import type { Role } from "./types";

export interface LocalUser {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  tenantId: number;
  doctorId: number | null;
  salt: string;
  hash: string;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface LocalTenant {
  id: number;
  name: string;
  type: string;
  city: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  whatsapp: string | null;
  plan: string;
  trialEndsAt: string;
  onboarded: boolean;
  createdAt: string;
}

interface Reset { email: string; code: string; expires: number }
interface DB { users: LocalUser[]; tenants: LocalTenant[]; resets: Reset[]; seq: number }

const KEY = "carechat_accounts_v1";

function read(): DB {
  try {
    const raw = localStorage.getItem(KEY);
    const db = raw ? (JSON.parse(raw) as Partial<DB>) : null;
    if (db && Array.isArray(db.users) && Array.isArray(db.tenants)) {
      return { users: db.users, tenants: db.tenants, resets: Array.isArray(db.resets) ? db.resets : [], seq: Number(db.seq) || 1000 };
    }
  } catch { /* storage unavailable */ }
  return { users: [], tenants: [], resets: [], seq: 1000 };
}

function write(db: DB) {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    throw new Error("Your browser is blocking storage, so the account couldn't be saved. Allow site data and try again.");
  }
}

export class LocalError extends Error {
  constructor(message: string, public field?: string) { super(message); }
}

const norm = (e: string) => e.trim().toLowerCase();

async function sha256(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function hashPassword(password: string, salt?: string) {
  const s = salt ?? Array.from(crypto.getRandomValues(new Uint8Array(16))).map((b) => b.toString(16).padStart(2, "0")).join("");
  return { salt: s, hash: await sha256(`${s}:${password}`) };
}

export function passwordProblem(pw: string): string | null {
  if (pw.length < 8) return "Use at least 8 characters.";
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return "Use letters and at least one number.";
  return null;
}

export const local = {
  findUser(email: string) {
    return read().users.find((u) => u.email === norm(email)) ?? null;
  },
  getUser(id: number) {
    return read().users.find((u) => u.id === id) ?? null;
  },
  getTenant(id: number) {
    return read().tenants.find((t) => t.id === id) ?? null;
  },
  staff(tenantId: number) {
    return read().users.filter((u) => u.tenantId === tenantId);
  },

  async register(input: { name: string; email: string; phone: string; password: string; clinic: string; type: string; city: string }) {
    const db = read();
    if (db.users.some((u) => u.email === norm(input.email))) {
      throw new LocalError("An account with this email already exists. Sign in instead.", "email");
    }
    const now = new Date();
    const tenant: LocalTenant = {
      id: ++db.seq, name: input.clinic.trim(), type: input.type, city: input.city.trim(),
      phone: input.phone || null, email: norm(input.email), address: null, whatsapp: input.phone || null,
      plan: "trial", trialEndsAt: new Date(now.getTime() + 14 * 864e5).toISOString(), onboarded: false, createdAt: now.toISOString(),
    };
    const { salt, hash } = await hashPassword(input.password);
    const user: LocalUser = {
      id: ++db.seq, name: input.name.trim(), email: norm(input.email), phone: input.phone || null, role: "owner",
      tenantId: tenant.id, doctorId: null, salt, hash, createdAt: now.toISOString(), lastLoginAt: now.toISOString(),
    };
    db.tenants.push(tenant);
    db.users.push(user);
    write(db);
    return { user, tenant };
  },

  async verify(email: string, password: string) {
    const db = read();
    const user = db.users.find((u) => u.email === norm(email));
    if (!user) return null;
    const { hash } = await hashPassword(password, user.salt);
    if (hash !== user.hash) return null;
    user.lastLoginAt = new Date().toISOString();
    write(db);
    return user;
  },

  /** Creates a 6-digit reset code valid for 15 minutes. Returns null if no such account. */
  startReset(email: string): string | null {
    const db = read();
    if (!db.users.some((u) => u.email === norm(email))) return null;
    const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, "0");
    db.resets = db.resets.filter((r) => r.email !== norm(email));
    db.resets.push({ email: norm(email), code, expires: Date.now() + 15 * 60_000 });
    write(db);
    return code;
  },

  async resetPassword(email: string, code: string, password: string) {
    const db = read();
    const r = db.resets.find((x) => x.email === norm(email) && x.code === code.trim());
    if (!r || r.expires < Date.now()) throw new LocalError("This code is wrong or has expired. Request a new one.", "code");
    const user = db.users.find((u) => u.email === norm(email));
    if (!user) throw new LocalError("No account found for this email.", "email");
    Object.assign(user, await hashPassword(password));
    db.resets = db.resets.filter((x) => x !== r);
    write(db);
  },

  updateProfile(id: number, data: { name: string; email: string; phone: string | null }) {
    const db = read();
    const user = db.users.find((u) => u.id === id);
    if (!user) throw new LocalError("Account not found.");
    if (db.users.some((u) => u.id !== id && u.email === norm(data.email))) {
      throw new LocalError("Another account already uses this email.", "email");
    }
    Object.assign(user, { name: data.name.trim(), email: norm(data.email), phone: data.phone || null });
    write(db);
    return user;
  },

  async changePassword(id: number, current: string, next: string) {
    const db = read();
    const user = db.users.find((u) => u.id === id);
    if (!user) throw new LocalError("Account not found.");
    if ((await hashPassword(current, user.salt)).hash !== user.hash) throw new LocalError("Your current password is not correct.", "current");
    Object.assign(user, await hashPassword(next));
    write(db);
  },

  /** Owners delete the whole clinic; other roles delete only themselves. */
  async deleteAccount(id: number, password: string) {
    const db = read();
    const user = db.users.find((u) => u.id === id);
    if (!user) throw new LocalError("Account not found.");
    if ((await hashPassword(password, user.salt)).hash !== user.hash) throw new LocalError("Password is not correct.", "password");
    if (user.role === "owner") {
      db.users = db.users.filter((u) => u.tenantId !== user.tenantId);
      db.tenants = db.tenants.filter((t) => t.id !== user.tenantId);
      try { localStorage.removeItem(`carechat_ws_${user.tenantId}`); } catch { /* ignore */ }
    } else {
      db.users = db.users.filter((u) => u.id !== id);
    }
    write(db);
  },

  updateTenant(id: number, data: Partial<LocalTenant>) {
    const db = read();
    const t = db.tenants.find((x) => x.id === id);
    if (!t) throw new LocalError("Clinic not found.");
    Object.assign(t, data);
    write(db);
    return t;
  },

  async addStaff(tenantId: number, data: { name: string; email: string; phone?: string | null; role: Role; password: string; doctorId?: number | null }) {
    const db = read();
    if (db.users.some((u) => u.email === norm(data.email))) throw new LocalError("Someone already uses this email.", "email");
    const { salt, hash } = await hashPassword(data.password);
    const user: LocalUser = {
      id: ++db.seq, name: data.name.trim(), email: norm(data.email), phone: data.phone || null, role: data.role, tenantId,
      doctorId: data.doctorId ?? null, salt, hash, createdAt: new Date().toISOString(), lastLoginAt: null,
    };
    db.users.push(user);
    write(db);
    return user;
  },

  removeStaff(tenantId: number, id: number) {
    const db = read();
    db.users = db.users.filter((u) => !(u.tenantId === tenantId && u.id === id && u.role !== "owner"));
    write(db);
  },
};
