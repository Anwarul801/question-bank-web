"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { useActiveTrack } from "@/components/track/TrackProvider";
import { api } from "@/lib/client";
import type { WebHome } from "@/lib/types";

const Ctx = createContext<{ home: WebHome | null; loading: boolean }>({ home: null, loading: false });

/**
 * Home-page data (GET web/home) of the active track. The server sends the default track's data with the page;
 * when the visitor has picked another track, that track's data is fetched and replaces it.
 */
export function HomeDataProvider({ initial, children }: { initial: WebHome | null; children: React.ReactNode }) {
  const track = useActiveTrack();
  const [other, setOther] = useState<{ id: number; data: WebHome | null } | null>(null);
  const isInitial = track.id === null || initial?.track?.id === track.id;

  useEffect(() => {
    if (isInitial || track.id === null) return;
    const id = track.id;
    let live = true;
    api<WebHome>("web/home", { query: { track_id: id } })
      .then((data) => live && setOther({ id, data }))
      .catch(() => live && setOther({ id, data: null }));
    return () => {
      live = false;
    };
  }, [track.id, isInitial]);

  const fetched = other && other.id === track.id ? other : null;
  // While another track loads, sections show a placeholder, never the wrong track's content.
  const value = isInitial ? { home: initial, loading: false } : { home: fetched?.data ?? null, loading: !fetched };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useHome = () => useContext(Ctx);
