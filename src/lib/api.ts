import { cacheLife, cacheTag } from "next/cache";
import { SITE } from "./site";
import type { WebHome } from "./types";

// Laravel API (D:\htdocs\abcquestion) — docs/api-v1.md
export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "https://abc.ikmbd.com/api/v1").replace(/\/$/, "");

export type TrackNode = {
  id: number;
  name: string;
  name_bn?: string | null;
  slug: string;
  icon?: string | null;
  color?: string | null;
  description?: string | null;
  is_featured?: boolean;
  children?: TrackNode[];
};

type ApiOk<T> = { data: T; message?: string };

/**
 * Public GET (no token). Returns null instead of throwing, so a page still
 * renders (with fallback data) when the API is down. Call it from a function
 * marked "use cache" so the result is cached (Cache Components is on).
 */
export async function apiGet<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${API_URL}/${path.replace(/^\//, "")}`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as ApiOk<T>;
    return json.data ?? null;
  } catch {
    return null;
  }
}

/** Track tree. Cached for hours; refresh on demand with revalidateTag("tracks"). */
export async function getTracks() {
  "use cache";
  cacheLife("hours");
  cacheTag("tracks");
  return apiGet<TrackNode[]>("tracks");
}

/** Home page of one track. Refresh on demand with revalidateTag("home"). */
export async function getHome(trackId: number) {
  "use cache";
  cacheLife("minutes");
  cacheTag("home");
  return apiGet<WebHome>(`web/home?track_id=${trackId}`);
}

export type Support = { phone?: string; email?: string; whatsapp?: string; facebook?: string; youtube?: string; telegram?: string };

const link = (v: string | undefined, host = "") => {
  const s = (v ?? "").trim();
  if (!s || s === "#") return undefined;
  if (/^https?:\/\//i.test(s)) return s;
  if (/^[a-z][a-z0-9+.-]*:/i.test(s)) return undefined; // javascript: and the like
  return s.startsWith("@") && host ? `${host}${s.slice(1)}` : `https://${s}`;
};

/** Contact details from the admin's Settings, else .env. What is not filled in anywhere is left out, so no dead links. */
export async function getSupport(): Promise<Support> {
  "use cache";
  cacheLife("hours");
  cacheTag("config");
  const c = await apiGet<{ support?: Support | [] }>("config");
  const s: Support = c?.support && !Array.isArray(c.support) ? c.support : {};
  return {
    phone: s.phone,
    email: s.email || SITE.email || undefined,
    whatsapp: s.whatsapp,
    facebook: link(s.facebook) ?? link(SITE.facebook),
    youtube: link(s.youtube) ?? link(SITE.youtube),
    telegram: link(s.telegram, "https://t.me/") ?? link(SITE.telegram, "https://t.me/"),
  };
}
