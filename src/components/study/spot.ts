"use client";

// "যেখানে থেমেছিলেন": the question bank remembers, per list (track · subject · topic · type), the question the
// learner reached, and which list they read last (like the app's StudySpot / LastStudy).

const SPOTS = "abc.study.spots";
const LAST = "abc.study.last";

export type ListPlace = {
  track: number | null;
  subject: number | null;
  topic: number | null;
  type: "mcq" | "written" | "viva";
  /** Written: "short" = the এক কথায় list (kept apart from লিখিত). */
  form?: "long" | "short";
};
export type LastStudy = ListPlace & { index: number; label: string; at: number };

export const placeKey = (p: ListPlace) => `${p.track ?? ""}|${p.subject ?? ""}|${p.topic ?? ""}|${p.type}${p.form === "short" ? "|short" : ""}`;

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function readSpot(p: ListPlace): number {
  const n = readJson<Record<string, number>>(SPOTS, {})[placeKey(p)];
  return typeof n === "number" && n > 0 ? n : 0;
}

export function saveSpot(p: ListPlace, index: number, label: string) {
  try {
    const all = readJson<Record<string, number>>(SPOTS, {});
    const k = placeKey(p);
    delete all[k]; // newest last
    all[k] = Math.max(0, index);
    const keys = Object.keys(all);
    for (const old of keys.slice(0, Math.max(0, keys.length - 200))) delete all[old];
    localStorage.setItem(SPOTS, JSON.stringify(all));
    const last: LastStudy = { ...p, index: Math.max(0, index), label, at: Date.now() };
    localStorage.setItem(LAST, JSON.stringify(last));
  } catch {
    /* storage blocked */
  }
}

/** The last list read. Given the current track, a list saved under another track is ignored (it would reopen the old track's questions). */
export function readLast(track?: number | null): LastStudy | null {
  const v = readJson<LastStudy | null>(LAST, null);
  if (!v || typeof v !== "object" || !("type" in v)) return null;
  return track === undefined || v.track === track ? v : null;
}
