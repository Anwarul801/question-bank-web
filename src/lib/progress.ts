"use client";

// Study progress — the same shape as the Android app (lib/core/progress.dart) and the server's
// GET / PUT me/progress, so answers, bookmarks, mistakes and the review queue follow the learner
// between the app and this website.

/** A wrong answer comes back after 1, then 3, then 7 days. [box 0..2, due day number (days since 1970, UTC)]. */
export const REVIEW_GAPS = [1, 3, 7];

export type Progress = {
  /** question id → true (right) / false (wrong) */
  answers: Record<number, boolean>;
  done: number[];
  bookmarks: number[];
  /** "topic:12" / "sub:5" / "subject:3" (optionally "@mcq" / "@written" / "@viva") → question ids seen there */
  topics: Record<string, number[]>;
  today: number;
  todayDate: string;
  /** y-m-d days with at least one answer (last 60) */
  days: string[];
  /** question id → [box, due] */
  reviews: Record<number, [number, number]>;
};

export const dayNo = (d: Date) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
export const todayNo = () => dayNo(new Date());
/** "2026-12-5" (no leading zeros, like the app) */
export const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

export function emptyProgress(): Progress {
  return { answers: {}, done: [], bookmarks: [], topics: {}, today: 0, todayDate: dayKey(new Date()), days: [], reviews: {} };
}

const toInt = (v: unknown) => {
  const n = typeof v === "number" ? v : parseInt(String(v), 10);
  return Number.isFinite(n) ? n : null;
};
const ints = (v: unknown) => [...new Set((Array.isArray(v) ? v : []).map(toInt).filter((x): x is number => x !== null))];

/** Reads any saved / server copy safely. The daily count carries over only on the same day. */
export function parseProgress(m: unknown): Progress {
  const o = (m && typeof m === "object" ? m : {}) as Record<string, unknown>;
  const date = dayKey(new Date());
  const answers: Record<number, boolean> = {};
  for (const [k, v] of Object.entries((o.answers as object) ?? {})) if (toInt(k) !== null) answers[toInt(k)!] = v === true;
  const topics: Record<string, number[]> = {};
  for (const [k, v] of Object.entries((o.topics as object) ?? {})) topics[k] = ints(v);
  const reviews: Record<number, [number, number]> = {};
  for (const [k, v] of Object.entries((o.reviews as object) ?? {}))
    if (toInt(k) !== null && Array.isArray(v) && v.length === 2) reviews[toInt(k)!] = [toInt(v[0]) ?? 0, toInt(v[1]) ?? todayNo()];
  return {
    answers,
    done: ints(o.done),
    bookmarks: ints(o.bookmarks),
    topics,
    today: o.todayDate === date ? (toInt(o.today) ?? 0) : 0,
    todayDate: date,
    days: (Array.isArray(o.days) ? o.days : []).map(String),
    reviews,
  };
}

const ymd = (s: string) => {
  const p = s.split("-").map((x) => parseInt(x, 10));
  return p.length === 3 && p.every(Number.isFinite) ? new Date(p[0], p[1] - 1, p[2]).getTime() : 0;
};

/** Joins two copies (browser + server): nothing done on either is lost; where both answered, [mine] wins. */
export function mergeProgress(mine: Progress, other: Progress): Progress {
  const topics: Record<string, number[]> = { ...other.topics };
  for (const [k, v] of Object.entries(mine.topics)) topics[k] = [...new Set([...(topics[k] ?? []), ...v])];
  const days = [...new Set([...other.days, ...mine.days])].sort((a, b) => ymd(a) - ymd(b));
  return {
    answers: { ...other.answers, ...mine.answers },
    done: [...new Set([...other.done, ...mine.done])],
    bookmarks: [...new Set([...other.bookmarks, ...mine.bookmarks])],
    topics,
    today: other.todayDate === mine.todayDate && other.today > mine.today ? other.today : mine.today,
    todayDate: mine.todayDate,
    days: days.slice(Math.max(0, days.length - 60)),
    reviews: { ...other.reviews, ...mine.reviews },
  };
}

/** Same content, whatever the order: then there is nothing to send. */
export function sameProgress(a: Progress, b: Progress) {
  const key = (p: Progress) =>
    JSON.stringify([
      Object.entries(p.answers).sort(),
      [...p.done].sort(),
      [...p.bookmarks].sort(),
      Object.entries(p.topics).map(([k, v]) => [k, [...v].sort()] as const).sort((x, y) => (x[0] < y[0] ? -1 : 1)),
      p.today,
      [...p.days].sort(),
      Object.entries(p.reviews).sort(),
    ]);
  return key(a) === key(b);
}

// ---- derived values -------------------------------------------------------------------------

export const answeredCount = (p: Progress) => Object.keys(p.answers).length;
export const correctCount = (p: Progress) => Object.values(p.answers).filter(Boolean).length;
export const accuracy = (p: Progress) => (answeredCount(p) ? correctCount(p) / answeredCount(p) : 0);
/** Wrong answers, newest first. */
export const mistakes = (p: Progress) =>
  Object.entries(p.answers)
    .filter(([, v]) => !v)
    .map(([k]) => Number(k))
    .reverse();
/** Questions due for review today or earlier, oldest first. */
export const dueReviews = (p: Progress): number[] => {
  // Nothing queued (also the prerendered blank): no clock read, so pages can prerender.
  if (!Object.keys(p.reviews).length) return [];
  const t = todayNo();
  return Object.entries(p.reviews)
    .filter(([, r]) => r[1] <= t)
    .sort((a, b) => a[1][1] - b[1][1])
    .map(([k]) => Number(k));
};
export const seenIn = (p: Progress, key: string) => p.topics[key]?.length ?? 0;
export const seenOf = (p: Progress, key: string, type: string) => p.topics[`${key}@${type}`]?.length ?? (type === "mcq" ? seenIn(p, key) : 0);

/** Days in a row up to today (or yesterday when nothing yet today). */
export function streak(p: Progress) {
  if (!p.days.length) return 0;
  const set = new Set(p.days);
  const d = new Date();
  if (!set.has(dayKey(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (set.has(dayKey(d))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

/** Topic keys a question counts towards ("subject:3", "topic:12", "sub:5", each also "@type"). */
export function topicKeys(q: { type?: string; subject?: { id: number } | null; topic?: { id: number } | null; sub_topic?: { id: number } | null }) {
  const base = [q.subject && `subject:${q.subject.id}`, q.topic && `topic:${q.topic.id}`, q.sub_topic && `sub:${q.sub_topic.id}`].filter(Boolean) as string[];
  return [...base, ...base.map((k) => `${k}@${q.type ?? "mcq"}`)];
}

// ---- changes (pure: old → new) --------------------------------------------------------------

function touch(topics: Record<string, number[]>, keys: string[], qid: number) {
  if (!keys.length) return topics;
  const t = { ...topics };
  for (const k of keys) if (!t[k]?.includes(qid)) t[k] = [...(t[k] ?? []), qid];
  return t;
}

function withToday(days: string[]) {
  const k = dayKey(new Date());
  if (days.includes(k)) return days;
  const all = [...days, k];
  return all.slice(Math.max(0, all.length - 60));
}

/** Wrong → back tomorrow. Right on a due review → next gap (1 → 3 → 7), then out of the queue. */
function review(reviews: Progress["reviews"], qid: number, right: boolean) {
  const t = todayNo();
  if (!right) return { ...reviews, [qid]: [0, t + REVIEW_GAPS[0]] as [number, number] };
  const r = reviews[qid];
  if (!r || r[1] > t) return reviews;
  const next = r[0] + 1;
  const all = { ...reviews };
  delete all[qid];
  if (next < REVIEW_GAPS.length) all[qid] = [next, t + REVIEW_GAPS[next]];
  return all;
}

export function withAnswer(p: Progress, qid: number, right: boolean, keys: string[] = []): Progress {
  const date = dayKey(new Date());
  const isNew = !(qid in p.answers);
  return {
    ...p,
    reviews: review(p.reviews, qid, right),
    answers: { ...p.answers, [qid]: right },
    topics: touch(p.topics, keys, qid),
    today: (p.todayDate === date ? p.today : 0) + (isNew ? 1 : 0),
    todayDate: date,
    days: withToday(p.days),
  };
}

export function withDone(p: Progress, qid: number, keys: string[] = []): Progress {
  const done = p.done.includes(qid) ? p.done.filter((x) => x !== qid) : [...p.done, qid];
  return { ...p, done, topics: touch(p.topics, keys, qid) };
}

export function withSeen(p: Progress, qid: number, keys: string[] = []): Progress {
  const t = touch(p.topics, keys, qid);
  return t === p.topics ? p : { ...p, topics: t };
}

export function withBookmark(p: Progress, qid: number): Progress {
  return { ...p, bookmarks: p.bookmarks.includes(qid) ? p.bookmarks.filter((x) => x !== qid) : [...p.bookmarks, qid] };
}

export function withoutMistake(p: Progress, qid: number): Progress {
  const answers = { ...p.answers };
  delete answers[qid];
  return { ...p, answers };
}
