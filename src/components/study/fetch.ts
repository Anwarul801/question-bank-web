"use client";

import { apiPage } from "@/lib/client";
import type { Question } from "@/lib/types";

/** The server lists at most 20 a page, so ids go in groups of 20 (all at once). */
const GROUP = 20;
export const MAX_IDS = 300;

/**
 * Questions by id (bookmarks, mistakes, the review queue), in the order given.
 * Ids the server no longer has (deleted, unpublished) are simply left out.
 */
export async function questionsByIds(ids: number[]): Promise<Question[]> {
  const list = [...new Set(ids)].slice(0, MAX_IDS);
  if (!list.length) return [];
  const groups: number[][] = [];
  for (let i = 0; i < list.length; i += GROUP) groups.push(list.slice(i, i + GROUP));
  const pages = await Promise.all(groups.map((g) => apiPage<Question>("questions", { query: { ids: g.join(","), per_page: GROUP } })));
  const byId = new Map<number, Question>();
  for (const p of pages) for (const q of p.data) byId.set(q.id, q);
  return list.map((id) => byId.get(id)).filter((q): q is Question => !!q);
}
