import type { User } from "./types";
import { demoRequest } from "./demo";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";
const FORCE_DEMO = process.env.NEXT_PUBLIC_DEMO_MODE === "true";
const TOKEN_KEY = "pac_token";
const USER_KEY = "pac_user";
export const DEMO_TOKEN = "demo";

export class ApiError extends Error {
  constructor(public status: number, message: string, public errors?: Record<string, string[]>) {
    super(message);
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
  isDemo: () => storage()?.getItem(TOKEN_KEY) === DEMO_TOKEN,
  save(token: string, user: User) {
    storage()?.setItem(TOKEN_KEY, token);
    storage()?.setItem(USER_KEY, JSON.stringify(user));
  },
  clear() {
    storage()?.removeItem(TOKEN_KEY);
    storage()?.removeItem(USER_KEY);
  },
};

export async function api<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const token = auth.token();
  if (token === DEMO_TOKEN) {
    return demoRequest<T>(path, init.method ?? "GET", init.body);
  }

  const res = await fetch(`${API_URL}${path}`, {
    method: init.method ?? "GET",
    headers: {
      Accept: "application/json",
      ...(init.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: init.body instanceof FormData ? init.body : init.body ? JSON.stringify(init.body) : undefined,
  });

  if (res.status === 401) {
    auth.clear();
    if (typeof window !== "undefined") window.location.href = "/login";
  }
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(res.status, data?.message ?? "Something went wrong. Please try again.", data?.errors);
  }
  return data as T;
}

/**
 * Sign in against the Laravel API. Demo accounts (…@demo.clinic) fall back to the
 * built-in demo clinic when the API is not reachable, so sales demos always work.
 */
export async function login(email: string, password: string): Promise<User> {
  const isDemoAccount = email.trim().toLowerCase().endsWith("@demo.clinic");
  if (FORCE_DEMO && isDemoAccount) return startDemo(email);

  try {
    const res = await fetch(`${API_URL}/auth/login`, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, device: "web" }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      throw new ApiError(res.status, data?.errors?.email?.[0] ?? data?.message ?? "Sign-in failed.");
    }
    auth.save(data.token, data.user);
    return data.user as User;
  } catch (e) {
    if (e instanceof ApiError) throw e;
    if (isDemoAccount) return startDemo(email);
    throw new ApiError(0, "Can't reach the server. Check your internet connection and try again.");
  }
}

function startDemo(email: string): User {
  const role = email.startsWith("reception") ? "reception" : email.startsWith("doctor") ? "doctor" : "owner";
  const user: User = {
    id: 1,
    name: role === "reception" ? "Rekha (Front desk)" : role === "doctor" ? "Dr. Ananya Mishra" : "Arnab Mohanty",
    email,
    role,
    doctor_id: role === "doctor" ? 1 : null,
    tenant: { id: 1, name: "Sunrise Multispeciality Clinic", slug: "sunrise", type: "polyclinic", plan: "clinic", wa_display_number: "+91 98765 43210" },
  };
  auth.save(DEMO_TOKEN, user);
  return user;
}

export async function logout() {
  if (!auth.isDemo()) {
    await api("/auth/logout", { method: "POST" }).catch(() => undefined);
  }
  auth.clear();
}
