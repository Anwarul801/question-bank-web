import type { TrackNode } from "./api";

/** Job and admission tracks are kept completely apart (rule of 8 Dec 2026). */
const ADMISSION_ROOTS = ["University Admission", "M.Sc Admission"];

export type TrackGroup = {
  key: "job" | "admission";
  name: string;
  cats: TrackNode[];
};

export function isAdmission(node: TrackNode) {
  return ADMISSION_ROOTS.includes(node.name) || /admission/i.test(node.slug);
}

export function groupTracks(roots: TrackNode[]): TrackGroup[] {
  return [
    { key: "job", name: "চাকরির প্রস্তুতি", cats: roots.filter((n) => !isAdmission(n)) },
    { key: "admission", name: "ভর্তি প্রস্তুতি", cats: roots.filter(isAdmission) },
  ];
}

export const label = (n: TrackNode) => n.name_bn || n.name;

/** Every descendant below a node, flattened (used for the chips inside a card). */
export function descendants(node: TrackNode): TrackNode[] {
  return (node.children ?? []).flatMap((c) => [c, ...descendants(c)]);
}

/** Path of Bangla names from a root down to the track with this id. */
export function findPath(roots: TrackNode[], id: number, trail: TrackNode[] = []): TrackNode[] | null {
  for (const n of roots) {
    const next = [...trail, n];
    if (n.id === id) return next;
    const hit = findPath(n.children ?? [], id, next);
    if (hit) return hit;
  }
  return null;
}

export function findByName(roots: TrackNode[], name: string): TrackNode | null {
  for (const n of roots) {
    if (n.name === name) return n;
    const hit = findByName(n.children ?? [], name);
    if (hit) return hit;
  }
  return null;
}

/** Short Bangla line under a category when the API sends no description. */
const CAT_DESC: Record<string, string> = {
  "IT Jobs": "আইটি / সিএসই পদের সব নিয়োগ পরীক্ষা",
  BCS: "প্রিলিমিনারি থেকে ভাইভা পর্যন্ত",
  Bank: "বাংলাদেশ ব্যাংক, সমন্বিত ও বিশেষায়িত ব্যাংক",
  "General Bank": "বেসরকারি ব্যাংকের নিয়োগ পরীক্ষা",
  "PSC (Non-Cadre)": "গ্রেড অনুযায়ী নন-ক্যাডার পদ",
  NTRCA: "শিক্ষক নিবন্ধন পরীক্ষা",
  "Primary Teacher": "সহকারী শিক্ষক নিয়োগ পরীক্ষা",
  "Govt Jobs": "মন্ত্রণালয়, অধিদপ্তর আর বিভিন্ন খাতের নিয়োগ",
  "Judicial Service (BJS)": "সহকারী জজ নিয়োগ পরীক্ষা",
  "University Admission": "বিভাগ আর ইউনিট অনুযায়ী ভর্তি পরীক্ষা",
  "M.Sc Admission": "সিএসই আর আইসিটিতে মাস্টার্স ভর্তি",
};

export const describe = (n: TrackNode) => n.description || CAT_DESC[n.name] || "";

