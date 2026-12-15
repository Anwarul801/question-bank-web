"use client";

import { useCallback, useEffect, useState } from "react";
import type { Question } from "./types";

// Saved (bookmarked) questions, kept in this browser. Shown on the dashboard.
const KEY = "abc.saved";
export type SavedQ = Pick<Question, "id" | "text" | "options" | "correct" | "answer" | "type" | "subject" | "asked_in">;

function read(): SavedQ[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
}

export function useSaved() {
  const [list, setList] = useState<SavedQ[]>([]);

  useEffect(() => {
    setList(read());
    const onStore = (e: StorageEvent) => e.key === KEY && setList(read());
    window.addEventListener("storage", onStore);
    return () => window.removeEventListener("storage", onStore);
  }, []);

  const write = (next: SavedQ[]) => {
    setList(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  const toggle = useCallback((q: Question) => {
    const cur = read();
    write(
      cur.some((x) => x.id === q.id)
        ? cur.filter((x) => x.id !== q.id)
        : [{ id: q.id, text: q.text, options: q.options, correct: q.correct, answer: q.answer, type: q.type, subject: q.subject, asked_in: q.asked_in }, ...cur].slice(0, 500),
    );
  }, []);

  const has = useCallback((id: number) => list.some((x) => x.id === id), [list]);
  const remove = useCallback((id: number) => write(read().filter((x) => x.id !== id)), []);

  return { list, toggle, has, remove };
}
