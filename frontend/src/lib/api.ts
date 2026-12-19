import { DEMO_TENANT_ID, DemoError, demoRequest, buildWorkspace, saveWorkspace, type ClinicSeed } from "./demo";
import { local, LocalError, type LocalTenant, type LocalUser } from "./local";
import type { User } from "./types";

/**
 * Two modes, same screens:
 *  - NEXT_PUBLIC_API_URL set → everything goes to the Laravel API (real accounts, WhatsApp, database)
 *  - not set (e.g. the Vercel showcase) → accounts and clinic data live in this browser (local.ts / demo.ts)
 */
const API_URL = process.env.NEXT_PUBLIC_API_URL || "";
export const HAS_API = API_URL !== "";
const TOKEN_KEY = "pac_token";
const USER_KEY = "pac_user";
export const DEMO_TOKEN = "demo";
export const DEMO_PASSWORD = "Demo@1234";

export class ApiError extends Error {
  constructor(public status: number, message: string, public errors?: Record<string, string[]>) {
    super(message);
  }
  field(name: string) {
    return this.errors?.[name]?.[0];
  }
}

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export const auth = {
  token: () => storage()?.getItem(TOKEN_KEY) ?? null,
  user: (): User | null => {
    const raw = storage()?.getItem(USER_KEY);
    try {
      return raw ? (JSON.parse(raw) as User) : null;
    } catch {
      return null;
    }
  },
  /** The shared Sunrise demo clinic (resets on reload). */
  isDemo: () => storage()?.getItem(TOKEN_KEY) === DEMO_TOKEN,
  /** A clinic account stored in this browser. */
  isLocal: () => (storage()?.getItem(TOKEN_KEY) ?? "").startsWith("local:"),
  save(token: string, user: User) {
    storage()?.setItem(TOKEN_KEY, token);
    storage()?.setItem(USER_KEY, JSON.stringify(user));
  },
  setUser(user: User) {
    storage()?.setItem(USER_KEY, JSON.stringify(user));
    if (typeof window !== "undefined") window.dispatchEvent(new Event("carechat:user"));
  },
  clear() {
    storage()?.removeItem(TOKEN_KEY);
    storage()?.removeItem(USER_KEY);
  },
};

function tenantId(): number {
  return auth.user()?.tenant?.id ?? DEMO_TENANT_ID;
}

const asApiError = (e: unknown) => {
  if (e instanceof ApiError) return e;
  if (e instanceof LocalError) return new ApiError(422, e.message, e.field ? { [e.field]: [e.message] } : undefined);
  if (e instanceof DemoError) return new ApiError(422, e.message, e.errors);
  return new ApiError(0, e instanceof Error ? e.message : "Something went wrong. Please try again.");
};

async function http<T>(path: string, init: { method?: string; body?: unknown; token?: string | null } = {}): Promise<T> {
  const token = init.token === undefined ? auth.token() : init.token;
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: init.method ?? "GET",
      headers: {
        Accept: "application/json",
        ...(init.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: init.body instanceof FormData ? init.body : init.body ? JSON.stringify(init.body) : undefined,
    });
  } catch {
    throw new ApiError(0, "Can't reach the server. Check your internet connection and try again.");
  }
  if (res.status === 401 && token) {
    auth.clear();
    if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) window.location.href = "/login/";
  }
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    const first = data?.errors ? (Object.values(data.errors)[0] as string[])?.[0] : null;
    throw new ApiError(res.status, first ?? data?.message ?? "Something went wrong. Please try again.", data?.errors);
  }
  return data as T;
}

/** Clinic data calls used by every screen. */
export async function api<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const token = auth.token();
  if (token === DEMO_TOKEN || token?.startsWith("local:") || !HAS_API) {
    try {
      return await demoRequest<T>(tenantId(), path, init.method ?? "GET", init.body);
    } catch (e) {
      throw asApiError(e);
    }
  }
  return http<T>(path, init);
}

// ---------------------------------------------------------------- accounts

function presentLocal(u: LocalUser, t: LocalTenant | null): User {
  return {
    id: u.id, name: u.name, email: u.email, role: u.role, doctor_id: u.doctorId, phone: u.phone, created_at: u.createdAt,
    tenant: t ? { id: t.id, name: t.name, slug: `clinic-${t.id}`, type: t.type, plan: t.plan, wa_display_number: t.whatsapp, onboarded: t.onboarded, trial_ends_at: t.trialEndsAt, city: t.city } : null,
  };
}

function demoUser(email: string): User {
  const role = email.startsWith("reception") ? "reception" : email.startsWith("doctor") ? "doctor" : "owner";
  return {
    id: role === "reception" ? 2 : role === "doctor" ? 3 : 1,
    name: role === "reception" ? "Rekha (Front desk)" : role === "doctor" ? "Dr. Ananya Mishra" : "Arnab Mohanty",
    email, role, doctor_id: role === "doctor" ? 1 : null, phone: null, created_at: null,
    tenant: { id: DEMO_TENANT_ID, name: "Sunrise Multispeciality Clinic", slug: "sunrise", type: "polyclinic", plan: "clinic", wa_display_number: "+91 98765 43210", onboarded: true, trial_ends_at: null, city: "Bhubaneswar" },
  };
}

export function openDemo(email = "owner@demo.clinic"): User {
  const user = demoUser(email);
  auth.save(DEMO_TOKEN, user);
  return user;
}

export async function login(email: string, password: string): Promise<User> {
  const e = email.trim().toLowerCase();
  if (e.endsWith("@demo.clinic") && password === DEMO_PASSWORD && !HAS_API) return openDemo(e);

  if (HAS_API) {
    const data = await http<{ token: string; user: User }>("/auth/login", { method: "POST", body: { email: e, password, device: "web" }, token: null });
    auth.save(data.token, data.user);
    return data.user;
  }

  const u = await local.verify(e, password);
  if (!u) {
    throw new ApiError(422, local.findUser(e)
      ? "That password isn't right. Try again or reset it."
      : "No account with this email on this device. Create one, or open the demo clinic.");
  }
  const user = presentLocal(u, local.getTenant(u.tenantId));
  auth.save(`local:${u.id}`, user);
  return user;
}

export interface SignupInput { name: string; email: string; phone: string; password: string; clinic: string; type: string; city: string }

export async function register(input: SignupInput): Promise<User> {
  if (HAS_API) {
    const data = await http<{ token: string; user: User }>("/auth/register", { method: "POST", body: input, token: null });
    auth.save(data.token, data.user);
    return data.user;
  }
  try {
    const { user, tenant } = await local.register(input);
    const presented = presentLocal(user, tenant);
    auth.save(`local:${user.id}`, presented);
    return presented;
  } catch (e) {
    throw asApiError(e);
  }
}

/** Saves the clinic set-up wizard (details + doctors) and marks the clinic as onboarded. */
export async function completeOnboarding(seed: Omit<ClinicSeed, "clinic"> & { clinic: { name: string; type: string; phone: string | null; address: string | null; city: string } }) {
  const user = auth.user();
  if (!user?.tenant) throw new ApiError(401, "Please sign in again.");
  if (HAS_API) {
    await http("/settings", { method: "PUT", body: { clinic: { name: seed.clinic.name, phone: seed.clinic.phone, address: seed.clinic.address } } });
    for (const d of seed.doctors) await http("/doctors", { method: "POST", body: d });
    await http("/onboarding/complete", { method: "POST" });
  } else {
    const t = local.updateTenant(user.tenant.id, { name: seed.clinic.name, type: seed.clinic.type, phone: seed.clinic.phone, address: seed.clinic.address, city: seed.clinic.city, whatsapp: seed.whatsapp, onboarded: true });
    saveWorkspace(t.id, buildWorkspace({
      clinic: { id: t.id, name: t.name, type: t.type, phone: t.phone, email: t.email, address: [t.address, t.city].filter(Boolean).join(", ") || null, maps_url: null, languages: ["en", "hi"], plan: t.plan, trial_ends_at: t.trialEndsAt },
      whatsapp: seed.whatsapp, doctors: seed.doctors, samples: seed.samples,
    }));
  }
  auth.setUser({ ...user, tenant: { ...user.tenant, name: seed.clinic.name, onboarded: true, wa_display_number: seed.whatsapp } });
}

/** Step 1 of reset. In browser mode returns the code so the screen can show it (no email server yet). */
export async function forgotPassword(email: string): Promise<{ demoCode: string | null }> {
  if (HAS_API) {
    await http("/auth/forgot-password", { method: "POST", body: { email }, token: null });
    return { demoCode: null };
  }
  if (email.trim().toLowerCase().endsWith("@demo.clinic")) {
    throw new ApiError(422, `Demo accounts can't be changed. Their password is ${DEMO_PASSWORD}.`);
  }
  return { demoCode: local.startReset(email) };
}

export async function resetPassword(email: string, code: string, password: string) {
  if (HAS_API) {
    await http("/auth/reset-password", { method: "POST", body: { email, code, password, password_confirmation: password }, token: null });
    return;
  }
  try {
    await local.resetPassword(email, code, password);
  } catch (e) {
    throw asApiError(e);
  }
}

function guardDemo() {
  if (auth.isDemo()) throw new ApiError(403, "This is the shared demo account, so it can't be edited. Create your own free clinic account to try this.");
}

export async function updateProfile(data: { name: string; email: string; phone: string | null }): Promise<User> {
  guardDemo();
  const user = auth.user()!;
  if (HAS_API && !auth.isLocal()) {
    const res = await http<{ user: User }>("/auth/profile", { method: "PUT", body: data });
    auth.setUser(res.user);
    return res.user;
  }
  try {
    const u = local.updateProfile(user.id, data);
    const next = presentLocal(u, local.getTenant(u.tenantId));
    auth.setUser(next);
    return next;
  } catch (e) {
    throw asApiError(e);
  }
}

export async function changePassword(current: string, next: string) {
  guardDemo();
  if (HAS_API && !auth.isLocal()) {
    await http("/auth/password", { method: "PUT", body: { current_password: current, password: next, password_confirmation: next } });
    return;
  }
  try {
    await local.changePassword(auth.user()!.id, current, next);
  } catch (e) {
    throw asApiError(e);
  }
}

export async function deleteAccount(password: string) {
  guardDemo();
  if (HAS_API && !auth.isLocal()) {
    await http("/auth/account", { method: "DELETE", body: { password } });
  } else {
    try {
      await local.deleteAccount(auth.user()!.id, password);
    } catch (e) {
      throw asApiError(e);
    }
  }
  auth.clear();
}

export async function logout() {
  if (HAS_API && !auth.isDemo() && !auth.isLocal()) {
    await http("/auth/logout", { method: "POST" }).catch(() => undefined);
  }
  auth.clear();
}
