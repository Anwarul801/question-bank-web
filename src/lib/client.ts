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

/**
 * Fired just before signing out, while the token still works. A listener may push a promise into
 * `detail.wait` (e.g. sending unsaved study progress); sign-out waits for those.
 */
export const BEFORE_SIGN_OUT_EVENT = "abc:before-sign-out";
export type BeforeSignOut = CustomEvent<{ wait: Promise<unknown>[] }>;

/** Fired when the server no longer accepts the saved token, so the page can show its signed-out state. */
export const SIGNED_OUT_EVENT = "abc:signed-out";

/** A 401 for this token: forget it (unless a newer sign-in already replaced it) and tell the page. */
export function dropToken(token: string) {
  try {
    if (localStorage.getItem(TOKEN_KEY) !== token) return;
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    return;
  }
  window.dispatchEvent(new Event(SIGNED_OUT_EVENT));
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
    if (res.status === 401 && token) dropToken(token);
    // Laravel's own texts are English ("Unauthenticated.", "Too Many Attempts.", "No query results for model …"):
    // a message with no Bangla in it is replaced by ours. 422 validation messages are kept as they are.
    const own = typeof json.message === "string" && (res.status === 422 || /[\u0980-\u09FF]/.test(json.message));
    const ours = res.status === 401 && !token ? "এটি দেখতে বা করতে লগইন করুন।" : statusMessage(res.status);
    throw new ApiError((own && json.message) || ours, res.status, json.errors);
  }
  return json;
}

/** Bangla text for an HTTP error the server did not explain in Bangla. */
export function statusMessage(status: number): string {
  if (status === 401) return "আপনার লগইনের মেয়াদ শেষ হয়েছে, আবার লগইন করুন।";
  if (status === 403) return "এই কাজটি করার অনুমতি আপনার নেই।";
  if (status === 404) return "যা খুঁজছেন তা পাওয়া যায়নি।";
  if (status === 419) return "পাতার মেয়াদ শেষ হয়েছে, পাতাটি রিফ্রেশ করে আবার চেষ্টা করুন।";
  if (status === 422) return "দেওয়া তথ্য ঠিক নেই, একবার দেখে আবার চেষ্টা করুন।";
  if (status === 429) return "একটু বেশি চেষ্টা হয়ে গেছে, এক মিনিট পরে আবার চেষ্টা করুন।";
  if (status >= 500) return "সার্ভারে সাময়িক সমস্যা হচ্ছে, একটু পরে আবার চেষ্টা করুন।";
  return "কিছু একটা সমস্যা হয়েছে, আবার চেষ্টা করুন।";
}

/** `data` of the answer. */
export async function api<T>(path: string, opts?: Opts): Promise<T> {
  return (await call(path, opts)).data as T;
}

/** The whole answer as sent (e.g. an object `data` with paging `meta`). */
export async function apiJson<T>(path: string, opts?: Opts): Promise<T> {
  return (await call(path, opts)) as T;
}

/** A paged list: `{data, meta}`. */
export async function apiPage<T>(path: string, opts?: Opts): Promise<Paged<T>> {
  const json = (await call(path, opts)) as Paged<T>;
  // A list is always an array (an odd answer would otherwise crash `.map` on the page).
  return { ...json, data: Array.isArray(json?.data) ? json.data : [] };
}
