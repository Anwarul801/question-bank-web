"use client";

import { useCallback, useSyncExternalStore } from "react";

// Questions a day the learner aims for (like the app's DailyGoalController). Kept in this browser.
const KEY = "abc.daily_goal";
const EVENT = "abc:daily-goal";
export const GOAL_CHOICES = [10, 20, 30, 50] as const;
export const DEFAULT_GOAL = 20;

function read(): number {
  try {
    const v = Number(localStorage.getItem(KEY));
    return v > 0 ? v : DEFAULT_GOAL;
  } catch {
    return DEFAULT_GOAL;
  }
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

/** [goal, setGoal] — the same value in every component and tab. */
export function useDailyGoal(): [number, (n: number) => void] {
  const goal = useSyncExternalStore(subscribe, read, () => DEFAULT_GOAL);
  const set = useCallback((n: number) => {
    try {
      localStorage.setItem(KEY, String(n));
    } catch {
      /* storage blocked */
    }
    window.dispatchEvent(new Event(EVENT));
  }, []);
  return [goal, set];
}
