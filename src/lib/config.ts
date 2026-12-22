"use client";

import { useEffect, useState } from "react";
import { api } from "./client";

export type SiteConfig = { free_mode?: boolean; support?: Record<string, string> | [] };

let cache: Promise<SiteConfig | null> | null = null;

/** GET config, asked once per visit. */
export function loadConfig() {
  cache ??= api<SiteConfig>("config").catch(() => {
    cache = null; // try again on the next page
    return null;
  });
  return cache;
}

/** Launch period ("Everything free" in the admin): nothing to sell, so upgrade cards stay hidden. True until known. */
export function useFreeMode() {
  const [free, setFree] = useState(true);
  useEffect(() => {
    let live = true;
    loadConfig().then((c) => live && c && setFree(c.free_mode !== false));
    return () => {
      live = false;
    };
  }, []);
  return free;
}
