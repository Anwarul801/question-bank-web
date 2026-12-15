"use client";

import { useSyncExternalStore } from "react";

// The learner's exam plan (the app's StudyPlan, kept in this browser): exam name + date.

const KEY = "abc.study_plan_v1";
const EVENT = "abc:study-plan";

export type StudyPlan = { exam: string; date: string }; // date: "YYYY-MM-DD"

let cache: { raw: string | null; plan: StudyPlan | null } = { raw: null, plan: null };

function read(): StudyPlan | null {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    /* storage blocked */
  }
  if (raw === cache.raw) return cache.plan;
  let plan: StudyPlan | null = null;
  try {
    const m = raw ? (JSON.parse(raw) as { exam?: unknown; date?: unknown }) : null;
    if (m && typeof m.exam === "string" && typeof m.date === "string" && /^\d{4}-\d{2}-\d{2}/.test(m.date)) plan = { exam: m.exam, date: m.date.slice(0, 10) };
  } catch {
    /* broken value: no plan */
  }
  cache = { raw, plan };
  return plan;
}

function subscribe(cb: () => void) {
  const onStore = (e: StorageEvent) => e.key === KEY && cb();
  window.addEventListener("storage", onStore);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener("storage", onStore);
    window.removeEventListener(EVENT, cb);
  };
}

/** `undefined` until read in the browser, then the plan or `null`. */
export function useStudyPlan(): StudyPlan | null | undefined {
  return useSyncExternalStore(subscribe, read, () => undefined);
}

export function savePlan(exam: string, date: string) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ exam, date }));
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event(EVENT));
}

export function clearPlan() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event(EVENT));
}

const localDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** Whole days from today to the exam (negative once it has passed). */
export function daysLeft(plan: StudyPlan) {
  const [y, m, d] = plan.date.split("-").map(Number);
  return Math.round((localDay(new Date(y, m - 1, d)) - localDay(new Date())) / 86400000);
}

/** "YYYY-MM-DD" of a local date. */
export const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
