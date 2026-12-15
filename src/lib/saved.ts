"use client";

import { useCallback, useEffect, useState } from "react";
import { useProgress } from "@/components/study/ProgressProvider";
import type { Question } from "./types";

// Saved (bookmarked) questions. Which ones are saved lives in study progress (synced with the app and
// the account); this keeps a copy of each saved question's text in the browser so lists show instantly.
const KEY = "abc.saved";
export type SavedQ = Pick<Question, "id" | "text" | "options" | "correct" | "answer" | "type" | "subject" | "asked_in">;

function read(): SavedQ[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
}

function write(next: SavedQ[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(next.slice(0, 500)));
  } catch {
    /* ignore */
  }
}

export function useSaved() {
  const { progress, toggleBookmark } = useProgress();
  const [cache, setCache] = useState<SavedQ[]>([]);

  useEffect(() => {
    setCache(read());
    const onStore = (e: StorageEvent) => e.key === KEY && setCache(read());
    window.addEventListener("storage", onStore);
    return () => window.removeEventListener("storage", onStore);
  }, []);

  const ids = progress.bookmarks;
  /** Saved questions whose text is in this browser (newest first). Ids saved elsewhere: see `ids`. */
  const list = cache.filter((q) => ids.includes(q.id));

  const toggle = useCallback(
    (q: Question) => {
      const added = toggleBookmark(q.id);
      const cur = read().filter((x) => x.id !== q.id);
      const next = added
        ? [{ id: q.id, text: q.text, options: q.options, correct: q.correct, answer: q.answer, type: q.type, subject: q.subject, asked_in: q.asked_in }, ...cur]
        : cur;
      write(next);
      setCache(next);
    },
    [toggleBookmark],
  );

  const has = useCallback((id: number) => ids.includes(id), [ids]);
  const remove = useCallback(
    (id: number) => {
      if (ids.includes(id)) toggleBookmark(id);
    },
    [ids, toggleBookmark],
  );

  return { list, ids, toggle, has, remove };
}
