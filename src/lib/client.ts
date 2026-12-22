"use client";

// Browser-side API calls. They go through /api/v1/* (our proxy) so the app signature stays on the server.

export const TOKEN_KEY = "abc.token";
const DEVICE_KEY = "abc.device";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public errors?: Record<string, string[]>,
  ) {
    super(message);
  }
}

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function deviceId(): string {
  try {
    let id = localStorage.getItem(DEVICE_KEY);
    if (!id) {
      id = "web-" + crypto.randomUUID();
      localStorage.setItem(DEVICE_KEY, id);
    }
    return id;
  } catch {
    return "web-anon";
  }
}

type Query = Record<string, string | number | boolean | null | undefined>;
type Opts = { method?: string; body?: unknown; query?: Query };

export type Paged<T> = { data: T[]; meta?: { current_page: number; last_page: number; per_page: number; total: number } };

async function call(path: string, { method = "GET", body, query }: Opts = {}) {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(query ?? {})) if (v !== null && v !== undefined && v !== "") qs.set(k, String(v));
  const headers: Record<string, string> = { Accept: "application/json", "X-Device-Id": deviceId() };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  let res: Response;
  try {
    res = await fetch(`/api/v1/${path.replace(/^\//, "")}${qs.size ? `?${qs}` : ""}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError("ইন্টারনেট সংযোগ দেখুন, তারপর আবার চেষ্টা করুন।", 0);
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token) {
      try {
        localStorage.removeItem(TOKEN_KEY);
      } catch {
        /* ignore */
      }
    }
    const fallback = res.status === 429 ? "একটু বেশি চেষ্টা হয়ে গেছে, এক মিনিট পরে আবার চেষ্টা করুন।" : "কিছু একটা সমস্যা হয়েছে।";
    // Laravel's own 429 / 5xx texts are English ("Too Many Attempts."): show ours instead.
    const own = typeof json.message === "string" && ((res.status !== 429 && res.status < 500) || /[\u0980-\u09FF]/.test(json.message));
    throw new ApiError((own && json.message) || fallback, res.status, json.errors);
  }
  return json;
}

/** `data` of the answer. */
export async function api<T>(path: string, opts?: Opts): Promise<T> {
  return (await call(path, opts)).data as T;
}

/** A paged list: `{data, meta}`. */
export async function apiPage<T>(path: string, opts?: Opts): Promise<Paged<T>> {
  return (await call(path, opts)) as Paged<T>;
}
