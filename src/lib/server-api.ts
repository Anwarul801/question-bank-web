import { cacheLife, cacheTag } from "next/cache";
import { API_URL } from "./api";
import { laravelPath, signHeaders, websiteHeaders } from "./sign";
import type { CircularDetail, PastExamDetail, Question } from "./types";

/** Server-side GET with the app signature. Returns null on any failure (the page shows "not found"). */
export async function signedGet<T>(rel: string): Promise<T | null> {
  try {
    const res = await fetch(`${API_URL}/${rel}`, {
      headers: { Accept: "application/json", "X-Device-Id": "web-server", ...websiteHeaders(), ...signHeaders(laravelPath(rel.split("?")[0])) },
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
  cacheTag(`question-${slug}`);
  const q = await signedGet<Question>(`questions/${encodeURIComponent(slug)}`);
  if (q) cacheLife("hours");
  else cacheLife("minutes"); // a miss (API down, question in a running live exam) is tried again soon
  return q;
}

/** Questions of a past paper that are in the public page itself; the visitor's browser loads the rest (counted by the API). */
export const PAPER_PREVIEW = 5;

export async function getPastExam(id: string) {
  "use cache";
  cacheTag(`past-exam-${id}`);
  const e = await signedGet<PastExamDetail>(`past-exams/${encodeURIComponent(id)}`);
  if (e) cacheLife("hours");
  else cacheLife("minutes");
  return e && { ...e, questions: e.questions.slice(0, PAPER_PREVIEW), questions_total: e.questions.length };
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

const NAMED: Record<string, string> = { nbsp: " ", amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
/** &#039; → ' and so on, in one pass (Next escapes the text again where it prints it). */
export const decode = (s: string) =>
  s.replace(/&(?:#(\d+)|#x([0-9a-f]+)|([a-z]+));/gi, (all, d, h, n) => {
    if (n) return NAMED[n.toLowerCase()] ?? all;
    const c = d ? Number(d) : parseInt(h, 16);
    return c > 0 && c <= 0x10ffff ? String.fromCodePoint(c) : all;
  });

/** JSON for a <script> tag: "<" escaped, so a question with "</script>" in it cannot close the tag. */
export const jsonLdText = (o: unknown) => JSON.stringify(o).replace(/</g, "\\u003c");

/** Text without tags, for meta descriptions. */
export function plain(html: string | null | undefined, max = 160) {
  const t = decode((html ?? "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
  return t.length > max ? t.slice(0, max - 1) + "…" : t;
}
