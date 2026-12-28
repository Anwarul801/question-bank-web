"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { api, BEFORE_SIGN_OUT_EVENT, type BeforeSignOut } from "@/lib/client";
import {
  emptyProgress,
  mergeProgress,
  parseProgress,
  sameProgress,
  topicKeys,
  withAnswer,
  withBookmark,
  withDone,
  withoutMistake,
  withSeen,
  type Progress,
} from "@/lib/progress";

const KEY = "abc.progress.v1";
const OWNER_KEY = "abc.progress.owner";
const OLD_SAVED = "abc.saved"; // bookmarks from before progress sync: folded in once
const OLD_DONE = "abc.saved.merged";

type Q = { id: number; type?: string; subject?: { id: number } | null; topic?: { id: number } | null; sub_topic?: { id: number } | null };

type Ctx = {
  progress: Progress;
  ready: boolean;
  /** The learner picked an option (MCQ). Feeds mistakes, the review queue, streak and topic progress. */
  answer: (q: Q, right: boolean) => void;
  toggleDone: (q: Q) => void;
  markSeen: (q: Q) => void;
  /** Returns true when the question is now bookmarked. */
  toggleBookmark: (id: number) => boolean;
  isBookmarked: (id: number) => boolean;
  clearMistake: (id: number) => void;
};

/** Before the browser copy loads (also what the server prerenders): no date read here. */
const BLANK: Progress = { answers: {}, done: [], bookmarks: [], topics: {}, today: 0, todayDate: "", days: [], reviews: {} };

const C = createContext<Ctx | null>(null);

function readLocal(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    const p = raw ? parseProgress(JSON.parse(raw)) : emptyProgress();
    if (!localStorage.getItem(OLD_DONE)) {
      const old = JSON.parse(localStorage.getItem(OLD_SAVED) ?? "[]") as { id: number }[];
      if (old.length) p.bookmarks = [...new Set([...p.bookmarks, ...old.map((x) => x.id)])];
      localStorage.setItem(OLD_DONE, "1");
      localStorage.setItem(KEY, JSON.stringify(p));
    }
    return p;
  } catch {
    return emptyProgress();
  }
}

/**
 * Keeps the learner's study progress in this browser and, when signed in, on the server (me/progress),
 * joined with what they did in the Android app. Changes in a row go to the server as one, 8 s later.
 */
export function ProgressProvider({ children }: { children: React.ReactNode }) {
  const { user, ready: authReady } = useAuth();
  const [progress, setProgress] = useState<Progress>(BLANK);
  const [ready, setReady] = useState(false);
  const ref = useRef(progress);
  const owner = useRef<number | null>(null);
  const dirty = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevUser = useRef<number | null>(null);

  const flush = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    if (!dirty.current || owner.current === null) return;
    dirty.current = false;
    try {
      await api("me/progress", { method: "PUT", body: { data: ref.current } });
    } catch {
      dirty.current = true;
    }
  }, []);

  const commit = useCallback(
    (next: Progress, push = true) => {
      ref.current = next;
      setProgress(next);
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        /* storage full / blocked */
      }
      if (push && owner.current !== null) {
        dirty.current = true;
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(flush, 8000);
      }
    },
    [flush],
  );

  // First load from this browser.
  useEffect(() => {
    const p = readLocal();
    ref.current = p;
    setProgress(p);
    setReady(true);
  }, []);

  // Sign in → join browser + server copies. Sign out → start empty (theirs stays on the server).
  useEffect(() => {
    if (!authReady || !ready) return;
    const id = user?.id ?? null;
    if (id && id !== owner.current) {
      let savedOwner: number | null = null;
      try {
        savedOwner = Number(localStorage.getItem(OWNER_KEY)) || null;
      } catch {
        /* ignore */
      }
      const local = savedOwner && savedOwner !== id ? emptyProgress() : ref.current;
      api<unknown>("me/progress")
        .then((server) => {
          const theirs = server && typeof server === "object" ? parseProgress(server) : emptyProgress();
          const joined = mergeProgress(local, theirs);
          owner.current = id;
          try {
            localStorage.setItem(OWNER_KEY, String(id));
          } catch {
            /* ignore */
          }
          commit(joined, false);
          if (sameProgress(joined, theirs)) return; // nothing new here: no write on every page load
          dirty.current = true;
          flush();
        })
        .catch(() => {
          /* offline: next visit tries again */
        });
    } else if (!id && prevUser.current) {
      owner.current = null;
      dirty.current = false;
      try {
        localStorage.removeItem(KEY);
        localStorage.removeItem(OWNER_KEY);
      } catch {
        /* ignore */
      }
      commit(emptyProgress(), false);
    }
    prevUser.current = id;
  }, [user, authReady, ready, commit, flush]);

  // Tab hidden / closed: send what is pending now.
  useEffect(() => {
    const onHide = () => document.visibilityState === "hidden" && flush();
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", flush);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", flush);
    };
  }, [flush]);

  // Signing out: send what is pending first (the browser copy is cleared afterwards).
  useEffect(() => {
    const onOut = (e: Event) => (e as BeforeSignOut).detail?.wait.push(flush());
    window.addEventListener(BEFORE_SIGN_OUT_EVENT, onOut);
    return () => window.removeEventListener(BEFORE_SIGN_OUT_EVENT, onOut);
  }, [flush]);

  // Another tab changed it.
  useEffect(() => {
    const onStore = (e: StorageEvent) => {
      if (e.key !== KEY || !e.newValue) return;
      try {
        const p = parseProgress(JSON.parse(e.newValue));
        ref.current = p;
        setProgress(p);
      } catch {
        /* ignore */
      }
    };
    window.addEventListener("storage", onStore);
    return () => window.removeEventListener("storage", onStore);
  }, []);

  const value = useMemo<Ctx>(
    () => ({
      progress,
      ready,
      answer: (q, right) => commit(withAnswer(ref.current, q.id, right, topicKeys(q))),
      toggleDone: (q) => commit(withDone(ref.current, q.id, topicKeys(q))),
      markSeen: (q) => {
        const next = withSeen(ref.current, q.id, topicKeys(q));
        if (next !== ref.current) commit(next);
      },
      toggleBookmark: (id) => {
        const next = withBookmark(ref.current, id);
        commit(next);
        return next.bookmarks.includes(id);
      },
      isBookmarked: (id) => progress.bookmarks.includes(id),
      clearMistake: (id) => commit(withoutMistake(ref.current, id)),
    }),
    [progress, ready, commit],
  );

  return <C.Provider value={value}>{children}</C.Provider>;
}

export function useProgress() {
  const ctx = useContext(C);
  if (!ctx) throw new Error("useProgress must be used inside <ProgressProvider>");
  return ctx;
}
