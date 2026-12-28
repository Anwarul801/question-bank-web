"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { TrackNode } from "@/lib/api";
import { findByName, findPath, groupTracks, label, type TrackGroup } from "@/lib/tracks";

/** The chosen track: its id, Bangla names from the root down, and the root (category) node. */
type Picked = { id: number; path: string[]; root: TrackNode } | null;

type TrackCtx = {
  groups: TrackGroup[];
  picked: Picked;
  pick: (id: number | null) => void;
  /** false until the saved pick has been read from this browser (before that the IT Jobs fallback is shown) */
  ready: boolean;
};

const Ctx = createContext<TrackCtx | null>(null);
const KEY = "abc.track";

/**
 * The visitor's chosen track. Optional on the website (people land from Google
 * on any page), kept in localStorage. After login it can be synced to the account.
 */
export function TrackProvider({ tracks, children }: { tracks: TrackNode[]; children: React.ReactNode }) {
  const [picked, setPicked] = useState<Picked>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as { id: number } | null;
      if (saved?.id) {
        const path = findPath(tracks, saved.id);
        if (path) setPicked({ id: saved.id, path: path.map(label), root: path[0] });
      }
    } catch {
      /* storage blocked: keep no selection */
    }
    setReady(true);
  }, [tracks]);

  const pick = useCallback(
    (id: number | null) => {
      const path = id ? findPath(tracks, id) : null;
      const next = id && path ? { id, path: path.map(label), root: path[0] } : null;
      setPicked(next);
      try {
        if (next) localStorage.setItem(KEY, JSON.stringify({ id: next.id }));
        else localStorage.removeItem(KEY);
      } catch {
        /* ignore */
      }
    },
    [tracks],
  );

  return <Ctx.Provider value={{ groups: groupTracks(tracks), picked, pick, ready }}>{children}</Ctx.Provider>;
}

/**
 * The track a page filters by: the visitor's pick, else IT Jobs.
 * `chosen` is false for the fallback, so a page can ask the visitor to pick.
 */
export function useActiveTrack() {
  const { groups, picked, ready } = useTrack();
  if (picked) return { id: picked.id, name: picked.path[picked.path.length - 1], rootName: picked.root.name, chosen: true, ready };
  const roots = groups.flatMap((g) => g.cats);
  const it = findByName(roots, "IT Jobs") ?? roots[0];
  return { id: it?.id ?? null, name: it ? label(it) : "সব", rootName: it?.name ?? null, chosen: false, ready };
}

export function useTrack() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useTrack must be used inside <TrackProvider>");
  return ctx;
}
