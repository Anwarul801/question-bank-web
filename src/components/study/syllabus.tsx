"use client";

import Link from "next/link";
import { createContext, useContext } from "react";
import { Icon, type IconName } from "@/components/ui/Icon";
import { bn } from "@/lib/bn";
import type { SyllabusLevel, SyllabusSection } from "@/lib/types";

// Shared bits of the syllabus pages (app lib/features/study/syllabus_screens.dart).

/** One colour per section, the same everywhere. */
export const SECTION_COLORS: Record<string, string> = {
  it: "#2563EB",
  writing: "#9333EA",
  maths: "#EA580C",
  gk: "#059669",
  bangla: "#DC2626",
  english: "#0891B2",
  science: "#65A30D",
  business: "#CA8A04",
  engineering: "#475569",
};
/** An official syllabus has many parts in one section (BCS: GK ×5): those take a colour each. */
export const PART_COLORS = ["#2563EB", "#DC2626", "#059669", "#EA580C", "#9333EA", "#0891B2", "#CA8A04", "#65A30D", "#DB2777", "#475569"];

export const LEVELS: Record<SyllabusLevel, [string, string]> = {
  high: ["খুব গুরুত্বপূর্ণ", "#DC2626"],
  medium: ["গুরুত্বপূর্ণ", "#EA580C"],
  low: ["কম এসেছে", "#64748B"],
  none: ["এখনো আসেনি", "#94A3B8"],
};

export const sectionColor = (key?: string | null) => (key && SECTION_COLORS[key]) || "#94A3B8";

type Part = { label: string; percent: number; key?: string };

/** The stacked bar + legend of a post's sections. */
export function SectionBar({ sections, light = false, byIndex = false }: { sections: Part[] | SyllabusSection[]; light?: boolean; byIndex?: boolean }) {
  if (!sections.length) return null;
  const color = (i: number, s: Part) => (byIndex ? PART_COLORS[i % PART_COLORS.length] : sectionColor(s.key));
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex h-2.5 w-full gap-0.5 overflow-hidden rounded-full" role="img" aria-label={sections.map((s) => `${s.label} ${bn(s.percent)}%`).join(", ")}>
        {(sections as Part[]).map((s, i) => (
          <span key={`${s.label}-${i}`} style={{ flexGrow: Math.max(1, s.percent), background: color(i, s) }} className="h-full first:rounded-l-full last:rounded-r-full" />
        ))}
      </div>
      <div className="flex flex-wrap gap-x-3.5 gap-y-1.5">
        {(sections as Part[]).map((s, i) => (
          <span key={`${s.label}-${i}`} className="flex items-center gap-1.5 text-[13px]">
            <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: color(i, s) }} />
            <span className={light ? "text-white/80" : "text-muted"}>{s.label}</span>
            <strong className={light ? "text-white" : "text-ink"}>{bn(s.percent)}%</strong>
          </span>
        ))}
      </div>
    </div>
  );
}

export function LevelPill({ level }: { level: SyllabusLevel }) {
  const [label, color] = LEVELS[level] ?? LEVELS.none;
  return (
    <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] font-semibold" style={{ color, background: `${color}1A` }}>
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />
      {label}
    </span>
  );
}

/**
 * The official syllabus on screen (BCS প্রিলিমিনারি / লিখিত / ভাইভা …) decides what the study links open:
 * "mcq" = MCQ and a test, "written" = written questions only, "viva" = viva questions; null = MCQ and written.
 */
export const SyllabusKind = createContext<"mcq" | "written" | "viva" | null>(null);

/** Where to study a subject / topic / sub-topic: read MCQ, read written, take a test. */
export function StudyLinks({
  ids,
  title,
  written = true,
}: {
  ids: { subject_id?: number | null; topic_id?: number | null; sub_topic_id?: number | null };
  title: string;
  written?: boolean;
}) {
  const kind = useContext(SyllabusKind);
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(ids)) if (v) q.set(k, String(v));
  const read = (type: string) => `/questions?${q}&type=${type}`;
  const test = `/practice?${q}&count=20&start=1&title=${encodeURIComponent(`টেস্ট, ${title}`)}`;
  const chip = (href: string, icon: IconName, label: string) => (
    <Link
      href={href}
      className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-navy-soft px-3 text-[13px] font-semibold text-navy transition hover:bg-navy hover:text-surface"
    >
      <Icon name={icon} size={15} />
      {label}
    </Link>
  );
  return (
    <div className="flex flex-wrap gap-2">
      {kind === "written" ? (
        chip(read("written"), "pen", "লিখিত প্রশ্ন পড়ুন")
      ) : kind === "viva" ? (
        chip(read("viva"), "pen", "ভাইভা প্রশ্ন পড়ুন")
      ) : (
        <>
          {chip(read("mcq"), "check", "MCQ পড়ুন")}
          {written && kind === null && chip(read("written"), "pen", "লিখিত")}
          {chip(test, "clock", "টেস্ট দিন")}
        </>
      )}
    </div>
  );
}

/** The subject's share of the post's questions, as a small ring. */
export function PercentRing({ value }: { value: number }) {
  const r = 20;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative flex h-12 w-12 shrink-0 items-center justify-center">
      <svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true" className="-rotate-90">
        <circle cx="24" cy="24" r={r} fill="none" strokeWidth="4.5" className="stroke-bg" />
        <circle
          cx="24"
          cy="24"
          r={r}
          fill="none"
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - Math.min(1, value / 100))}
          className="stroke-navy"
        />
      </svg>
      <span className="absolute text-[12px] font-bold">{bn(Math.round(value))}%</span>
    </span>
  );
}
