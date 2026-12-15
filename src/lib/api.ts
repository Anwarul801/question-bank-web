import { cacheLife, cacheTag } from "next/cache";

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
