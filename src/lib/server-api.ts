import { cacheLife, cacheTag } from "next/cache";
import { API_URL } from "./api";
import { laravelPath, signHeaders } from "./sign";
import type { CircularDetail, PastExamDetail, Question } from "./types";

/** Server-side GET with the app signature. Returns null on any failure (the page shows "not found"). */
async function signedGet<T>(rel: string): Promise<T | null> {
  try {
    const res = await fetch(`${API_URL}/${rel}`, {
      headers: { Accept: "application/json", "X-Device-Id": "web-server", ...signHeaders(laravelPath(rel.split("?")[0])) },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return null;
    return ((await res.json()) as { data: T }).data ?? null;
  } catch {
    return null;
  }
}

export async function getQuestion(slug: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(`question-${slug}`);
  return signedGet<Question>(`questions/${encodeURIComponent(slug)}`);
}

export async function getPastExam(id: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(`past-exam-${id}`);
  return signedGet<PastExamDetail>(`past-exams/${encodeURIComponent(id)}`);
}

export async function getCircular(slug: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag(`circular-${slug}`);
  return signedGet<CircularDetail>(`circulars/${encodeURIComponent(slug)}`);
}

export async function getPage(slug: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(`page-${slug}`);
  return signedGet<{ title: string; body: string; slug: string }>(`pages/${encodeURIComponent(slug)}`);
}

/** Text without tags, for meta descriptions. */
export function plain(html: string | null | undefined, max = 160) {
  const t = (html ?? "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
  return t.length > max ? t.slice(0, max - 1) + "…" : t;
}
