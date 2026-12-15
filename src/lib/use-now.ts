"use client";

import { useEffect, useState } from "react";

/**
 * The current time, read in the browser after the first render (null before). Prerendered pages
 * (Cache Components) may not read the clock while rendering, so date-dependent UI waits for this.
 */
export function useNow(): Date | null {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => setNow(new Date()), []);
  return now;
}

/**
 * False on the server and during hydration, true after. For UI that depends on browser-only state (the
 * signed-in user) inside a Suspense boundary that hydrates late, so its first render matches the HTML.
 */
export function useMounted(): boolean {
  const [m, setM] = useState(false);
  useEffect(() => setM(true), []);
  return m;
}
