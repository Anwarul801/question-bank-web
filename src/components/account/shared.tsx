"use client";

// Small pieces shared by the account / result / commerce / jobs pages.

import { useCallback, useEffect, useRef, useState } from "react";
import { useInShell } from "@/components/ui/kit";
import { bn } from "@/lib/bn";
import { ApiError, apiPage, dropToken, getToken, statusMessage } from "@/lib/client";

export const card = "rounded-xl border border-line bg-surface p-5";

type Tone = "ok" | "amber" | "brand" | "navy" | "muted";
const TONE: Record<Tone, string> = {
  ok: "bg-ok-soft text-ok",
  amber: "bg-amber-soft text-amber",
  brand: "bg-brand-soft text-brand",
  navy: "bg-navy-soft text-navy",
  muted: "bg-bg text-muted",
};

export function Pill({ tone = "navy", children, className = "" }: { tone?: Tone; children: React.ReactNode; className?: string }) {
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${TONE[tone]} ${className}`}>{children}</span>;
}

/** Round photo, or the first letter on navy. */
export function Avatar({ src, name, size = 56, className = "" }: { src: string | null | undefined; name: string; size?: number; className?: string }) {
  const style = { width: size, height: size };
  if (src)
    // eslint-disable-next-line @next/next/no-img-element -- avatar from Google / the API
    return <img src={src} alt="" style={style} className={`shrink-0 rounded-full object-cover ${className}`} />;
  return (
    <span style={{ ...style, fontSize: size * 0.4 }} className={`flex shrink-0 items-center justify-center rounded-full bg-navy-soft font-bold text-navy ${className}`}>
      {(name || "?").slice(0, 1)}
    </span>
  );
}

/** 120 → "৳১২০", 99.5 → "৳৯৯.৫" */
export const money = (n: number | null | undefined) => `৳${bn(Math.round((n ?? 0) * 100) / 100)}`;

/** Score with at most two decimals. */
export const num2 = (n: number | null | undefined) => bn(Math.round((n ?? 0) * 100) / 100);

/** 754 → "১২:৩৪" */
export function clock(sec: number | null | undefined) {
  const s = Math.max(0, Math.round(sec ?? 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = String(s % 60).padStart(2, "0");
  return bn(h ? `${h}:${String(m).padStart(2, "0")}:${r}` : `${m}:${r}`);
}

/** Whole days until a date (negative once passed). Call only after data has loaded (not during prerender). */
export function daysUntil(iso: string | null | undefined) {
  if (!iso) return null;
  return Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000);
}

/** The current time, ticking every minute (0 until mounted, so prerender stays pure). */
export function useNow(everyMs = 60_000) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const t = setInterval(tick, everyMs);
    return () => clearInterval(t);
  }, [everyMs]);
  return now;
}

/** "৩ দিন ৪ ঘণ্টা বাকি" */
export function timeLeft(iso: string) {
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return "সময় শেষ";
  const d = Math.floor(ms / 86400000);
  const h = Math.floor((ms % 86400000) / 3600000);
  if (d > 0) return `${bn(d)} দিন ${bn(h)} ঘণ্টা বাকি`;
  if (h > 0) return `${bn(h)} ঘণ্টা বাকি`;
  return "আজই";
}

/** Links in notifications are the app's routes: turn them into this site's. */
export function webLink(raw: string | null | undefined): { href: string; external: boolean } | null {
  const link = (raw ?? "").trim();
  // Empty, "#" or a script / app-only scheme (javascript:, intent:, …): nothing to open.
  if (!link || link === "#" || /^#/.test(link)) return null;
  if (/^https?:\/\//i.test(link)) return { href: link, external: true };
  if (link.startsWith("//")) return { href: `https:${link}`, external: true };
  if (/^(mailto|tel):/i.test(link)) return { href: link, external: true };
  if (/^[a-z][a-z0-9+.-]*:/i.test(link)) return null;
  if (/^www\./i.test(link)) return { href: `https://${link}`, external: true };
  const map: [RegExp, (m: RegExpMatchArray) => string][] = [
    [/^\/exam\/(\d+)/, (m) => `/exams/${m[1]}`],
    [/^\/exam\/?$/, () => "/exams"],
    [/^\/circular\/([^/?#]+)/, (m) => `/circulars/${m[1]}`],
    [/^\/past-exam\/(\d+)/, (m) => `/past-exams/${m[1]}`],
    [/^\/packages/, () => "/pricing"],
    [/^\/page\/([^/?#]+)/, (m) => `/${m[1]}`],
    [/^\/study.*/, () => "/questions"],
    [/^\/attempt\/(\d+)/, (m) => `/result/${m[1]}`],
  ];
  for (const [re, to] of map) {
    const m = link.match(re);
    if (m) return { href: to(m), external: false };
  }
  return { href: link.startsWith("/") ? link : `/${link}`, external: false };
}

/** Copy text; true when it worked. */
export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/**
 * multipart/form-data through our /api/v1 proxy (avatar, question photos).
 * `api()` always sends JSON, so this sets the same headers itself and lets the browser set the boundary.
 */
export async function postForm<T>(path: string, form: FormData): Promise<{ data: T; message?: string }> {
  const headers: Record<string, string> = { Accept: "application/json" };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  try {
    const d = localStorage.getItem("abc.device");
    if (d) headers["X-Device-Id"] = d;
  } catch {
    /* ignore */
  }
  let res: Response;
  try {
    res = await fetch(`/api/v1/${path.replace(/^\//, "")}`, { method: "POST", headers, body: form });
  } catch {
    throw new ApiError("ইন্টারনেট সংযোগ দেখুন, তারপর আবার চেষ্টা করুন।", 0);
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token) dropToken(token);
    const fallback = res.status === 413 ? "ফাইল অনেক বড়। ছোট ফাইল দিন।" : statusMessage(res.status);
    // An English server text ("Unauthenticated.", "Server Error") is replaced; 422 validation messages stay.
    const own = typeof json.message === "string" && (res.status === 422 || /[\u0980-\u09FF]/.test(json.message));
    throw new ApiError((own && json.message) || fallback, res.status, json.errors);
  }
  return { data: json.data as T, message: json.message };
}

/** A paged list: first page on mount (or when `key` changes), "আরও দেখুন" for the next. */
export function usePaged<T>(path: string | null, query?: Record<string, string | number | null | undefined>) {
  const [items, setItems] = useState<T[]>([]);
  const [page, setPage] = useState(0);
  const [last, setLast] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const qKey = JSON.stringify(query ?? {});
  const seq = useRef(0);

  const load = useCallback(
    async (p: number) => {
      if (!path) return;
      const my = ++seq.current;
      setLoading(true);
      setError(null);
      try {
        const res = await apiPage<T>(path, { query: { ...JSON.parse(qKey), page: p } });
        if (my !== seq.current) return;
        setItems((cur) => (p === 1 ? res.data : [...cur, ...res.data]));
        setPage(p);
        setLast(res.meta?.last_page ?? 1);
      } catch (e) {
        if (my === seq.current) setError((e as Error).message);
      } finally {
        if (my === seq.current) setLoading(false);
      }
    },
    [path, qKey],
  );

  useEffect(() => {
    load(1);
  }, [load]);

  return {
    items,
    setItems,
    loading,
    error,
    hasMore: page < last,
    more: () => load(page + 1),
    reload: () => load(1),
    retry: () => load(Math.max(1, page + (items.length ? 1 : 0))),
  };
}

/** Bottom of a paged list: spinner, error, empty and "আরও দেখুন". */
export function MoreButton({ loading, hasMore, onMore }: { loading: boolean; hasMore: boolean; onMore: () => void }) {
  if (loading || !hasMore) return null;
  return (
    <button type="button" onClick={onMore} className="inline-flex h-11 items-center justify-center gap-2 self-center rounded-xl border border-line bg-surface px-5 font-semibold">
      আরও দেখুন
    </button>
  );
}

/** A narrow page column under PageHead. */
export function Column({ children, wide = false }: { children: React.ReactNode; wide?: boolean }) {
  if (useInShell()) return <div className={`flex w-full flex-col gap-4 pt-6 ${wide ? "" : "max-w-[920px]"}`}>{children}</div>;
  // Not .container-x: that class is unlayered CSS and would override a max-w utility.
  return <div className={`mx-auto flex w-full flex-col gap-4 px-6 pb-18 pt-7 ${wide ? "max-w-[1200px]" : "max-w-[880px]"}`}>{children}</div>;
}
