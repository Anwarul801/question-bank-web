import { ymd } from "@/components/tools/studyPlan";
import type { PrepTopic } from "./types";

export type PlanBlock = { from: number; to: number; topics: PrepTopic[] }; // day numbers from 1; no topics = revision
export type PrepPlan = { days: number; blocks: PlanBlock[]; dropped: number };

/** More topics than this in a day is not studying. */
const PER_DAY = 4;

/**
 * Splits the days before the exam over the topics, most asked first. The last fifth (at most 7 days) is for
 * revision. With few days several topics share a day and the least asked are left out; with many days
 * the topics that come most get more of them. Every day belongs to exactly one block.
 */
export function buildPlan(topics: PrepTopic[], days: number): PrepPlan {
  if (days < 1 || !topics.length) return { days: Math.max(0, days), blocks: [], dropped: 0 };
  const revision = days < 3 ? 0 : Math.min(7, Math.max(1, Math.floor(days / 5)));
  const study = days - revision;
  const list = topics.slice(0, study * PER_DAY);
  const blocks: PlanBlock[] = [];

  if (list.length >= study) {
    for (let d = 0; d < study; d++)
      blocks.push({ from: d + 1, to: d + 1, topics: list.slice(Math.floor((d * list.length) / study), Math.floor(((d + 1) * list.length) / study)) });
  } else {
    // one day each, the rest by how often the topic came (largest remainder)
    const extra = study - list.length;
    const sum = list.reduce((a, t) => a + t.count, 0) || 1;
    const share = list.map((t) => (t.count * extra) / sum);
    const add = share.map(Math.floor);
    let left = extra - add.reduce((a, b) => a + b, 0);
    for (const i of share.map((s, i) => [s - Math.floor(s), i]).sort((a, b) => b[0] - a[0]).map((x) => x[1])) if (left-- > 0) add[i]++;
    let day = 1;
    list.forEach((t, i) => {
      blocks.push({ from: day, to: day + add[i], topics: [t] });
      day += add[i] + 1;
    });
  }
  if (revision) blocks.push({ from: study + 1, to: days, topics: [] });
  return { days, blocks, dropped: topics.length - list.length };
}

/** The date of day n of a plan that started on `start` ("YYYY-MM-DD"). */
export function dayOf(start: string, n: number) {
  const [y, m, d] = start.split("-").map(Number);
  return ymd(new Date(y, m - 1, d + n - 1));
}

export const daysBetween = (a: string, b: string) => {
  const at = (s: string) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
  return Math.round((at(b) - at(a)) / 86400000);
};

// ---- kept in this browser: exam date, the day the plan was made, topics finished ----
export type SavedPrep = { date: string; start: string; done: number[]; /** finished before the plan was (re)made: not in it */ skip?: number[] };
const KEY = "abc.prep_v1";

function all(): Record<string, SavedPrep> {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}
export const loadPrep = (key: string): SavedPrep | null => {
  const s = all()[key];
  return s && /^\d{4}-\d{2}-\d{2}$/.test(s.date) && /^\d{4}-\d{2}-\d{2}$/.test(s.start) && Array.isArray(s.done) ? s : null;
};
export function savePrep(key: string, value: SavedPrep | null) {
  const v = all();
  if (value) v[key] = value;
  else delete v[key];
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
  } catch {
    /* storage blocked: the plan lives until the page is closed */
  }
}
