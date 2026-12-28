"use client";

// Exam routine pieces (API exam-plans): what each day's exam covers, shared by the routine page, the dashboard and the exam page.

import Link from "next/link";
import { useEffect, useState } from "react";
import { Pill } from "@/components/account/shared";
import { Icon } from "@/components/ui/Icon";
import { bn } from "@/lib/bn";
import { api } from "@/lib/client";
import type { ExamPlan, ExamPlanToday, RoutineItem, RoutineState, RoutineSyllabus } from "@/lib/types";
import { useNow } from "@/lib/use-now";

const TZ = "Asia/Dhaka";

/** "2026-12-27" → "২৭ ডিসেম্বর" */
export const fmtDay = (date: string, withYear = false) =>
  new Date(`${date}T12:00:00+06:00`).toLocaleDateString("bn-BD", { day: "numeric", month: "long", ...(withYear ? { year: "numeric" } : {}), timeZone: TZ });

/** ISO time → "সকাল ৮:০০" */
export const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString("bn-BD", { hour: "numeric", minute: "2-digit", timeZone: TZ });

/** "08:00" (Dhaka) → "সকাল ৮:০০" */
export const fmtHm = (hm: string | null | undefined) => (hm ? fmtTime(`2000-01-01T${hm.slice(0, 5)}:00+06:00`) : "");

/** Today's date in Dhaka, YYYY-MM-DD. */
export const dhakaDate = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(d);

/** The state by the browser clock once it is known; the API's (cached) state before. */
export function liveState(item: RoutineItem, now: Date | null): RoutineState {
  if (!now) return item.state;
  const t = now.getTime();
  if (t < new Date(item.starts_at).getTime()) return "upcoming";
  if (t > new Date(item.ends_at).getTime()) return "ended";
  return "running";
}

export const subjectName = (s: { subject: string | null; subject_bn: string | null }) => s.subject_bn || s.subject || "বিষয়";
export const nameOf = (x: { name: string; name_bn?: string | null }) => x.name_bn || x.name;

/** Badge text of an item: the subject of a daily exam, "সাপ্তাহিক মডেল টেস্ট" for the weekly one. */
export const itemBadge = (i: RoutineItem) => (i.kind === "weekly" ? "সাপ্তাহিক মডেল টেস্ট" : i.subject ? nameOf(i.subject) : i.syllabus[0] ? subjectName(i.syllabus[0]) : "দৈনিক পরীক্ষা");

export function StatePill({ state, done }: { state: RoutineState; done?: boolean }) {
  if (done) return <Pill tone="ok">দেওয়া হয়েছে</Pill>;
  if (state === "running")
    return (
      <Pill tone="brand">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red opacity-60" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-red" />
        </span>
        এখন চলছে
      </Pill>
    );
  if (state === "upcoming") return <Pill tone="navy">আসন্ন</Pill>;
  return <Pill tone="muted">শেষ</Pill>;
}

const topicLink = (subjectId: number, topicId?: number) => `/questions?subject_id=${subjectId}${topicId ? `&topic_id=${topicId}` : ""}&type=mcq`;
const testLink = (subjectId: number, topicId: number | undefined, title: string) =>
  `/practice?subject_id=${subjectId}${topicId ? `&topic_id=${topicId}` : ""}&count=20&start=1&title=${encodeURIComponent(`টেস্ট: ${title}`)}`;

/** Subject › topics › question count, each topic a link to its questions and a quick test. */
export function SyllabusList({ syllabus, compact = false }: { syllabus: RoutineSyllabus[]; compact?: boolean }) {
  if (!syllabus.length) return <p className="text-sm text-muted">এই পরীক্ষার টপিক এখনো ঠিক হয়নি।</p>;
  return (
    <ul className="flex flex-col gap-3">
      {syllabus.map((s) => (
        <li key={s.subject_id} className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Link href={topicLink(s.subject_id)} className="text-[15px] font-bold text-ink hover:text-navy">
              {subjectName(s)}
            </Link>
            <span className="text-[13px] font-semibold text-muted">{bn(s.question_count)}টি প্রশ্ন</span>
          </div>
          {s.topics.length > 0 && (
            <ul className={compact ? "flex flex-wrap gap-1.5" : "flex flex-col divide-y divide-line rounded-xl border border-line"}>
              {s.topics.map((t) =>
                compact ? (
                  <li key={t.id}>
                    <Link href={topicLink(s.subject_id, t.id)} className="inline-block rounded-md bg-bg px-2 py-1 text-[13px] text-ink hover:text-navy">
                      {nameOf(t)}
                    </Link>
                  </li>
                ) : (
                  <li key={t.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2.5">
                    <span className="min-w-0 flex-1 text-[14.5px] leading-snug">
                      {nameOf(t)}
                      {t.question_count ? <span className="text-muted">, {bn(t.question_count)}টি প্রশ্ন</span> : null}
                    </span>
                    <span className="flex shrink-0 gap-3 text-[13px] font-semibold print:hidden">
                      <Link href={topicLink(s.subject_id, t.id)} className="text-navy">
                        প্রশ্ন পড়ুন
                      </Link>
                      <Link href={testLink(s.subject_id, t.id, nameOf(t))} className="text-brand">
                        টেস্ট দিন
                      </Link>
                    </span>
                  </li>
                ),
              )}
            </ul>
          )}
        </li>
      ))}
    </ul>
  );
}

/** "সিলেবাস" block on an exam made from a routine. */
export function RoutineSyllabusBlock({ routine }: { routine: { plan_slug: string | null; plan_name: string | null; kind: "daily" | "weekly"; date: string; week_no: number; syllabus: RoutineSyllabus[] } }) {
  const href = routine.plan_slug ? `/routine/${routine.plan_slug}?week=${routine.week_no}` : "/routine";
  return (
    <section aria-label="সিলেবাস" className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-5">
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="text-lg font-bold">সিলেবাস</h2>
          <span className="text-[13px] text-muted">
            {routine.plan_name ? `${routine.plan_name}, ` : ""}
            {bn(routine.week_no)} নম্বর সপ্তাহ, {fmtDay(routine.date)} ({routine.kind === "weekly" ? "সাপ্তাহিক মডেল টেস্ট" : "দৈনিক পরীক্ষা"})
          </span>
        </div>
        <Link href={href} className="flex shrink-0 items-center gap-1 text-[13px] font-semibold text-navy">
          পুরো রুটিন
          <Icon name="chevRight" size={14} stroke={2.4} />
        </Link>
      </header>
      <SyllabusList syllabus={routine.syllabus} />
    </section>
  );
}

type Load<T> = T | null | "error";

/** Today's routine exams (and this week's model test) for the active track. Renders nothing when no routine has any. */
export function TodayRoutine({ trackId, className = "" }: { trackId: number | null; className?: string }) {
  // Kept with the track it is for: after another track is picked the old track's exams are not shown while the new ones load.
  const [got, setGot] = useState<{ track: number | null; data: Load<ExamPlanToday[]> } | null>(null);
  const data: Load<ExamPlanToday[]> = got && got.track === trackId ? got.data : null;
  const now = useNow();

  useEffect(() => {
    let alive = true;
    api<ExamPlanToday[]>("exam-plans/today", { query: { track_id: trackId } })
      .then((d) => alive && setGot({ track: trackId, data: d }))
      .catch(() => alive && setGot({ track: trackId, data: "error" }));
    return () => {
      alive = false;
    };
  }, [trackId]);

  if (data === "error" || (Array.isArray(data) && !data.some((p) => p.items.length))) return null;
  const today = now ? dhakaDate(now) : null;

  return (
    <section aria-label="আজকের পরীক্ষা" className={`flex min-w-0 flex-col gap-4 rounded-2xl border border-line bg-surface p-5 shadow-[0_1px_2px_rgba(11,27,51,.03)] ${className}`}>
      <header className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="text-[17px] font-bold leading-snug">আজকের পরীক্ষা</h2>
          <p className="text-[13px] leading-snug text-muted">রুটিন অনুযায়ী আজকের বিষয়ভিত্তিক পরীক্ষা আর এই সপ্তাহের মডেল টেস্ট</p>
        </div>
        <Link href="/routine" className="flex shrink-0 items-center gap-1 text-[13px] font-semibold text-navy">
          রুটিন
          <Icon name="chevRight" size={14} stroke={2.4} />
        </Link>
      </header>
      {data === null ? (
        <div className="h-28 animate-pulse rounded-xl bg-bg" />
      ) : (
        <div className="flex flex-col gap-4">
          {data
            .filter((p) => p.items.length)
            .map((p) => (
              <div key={p.id} className="flex flex-col gap-2">
                {data.length > 1 && <span className="text-xs font-bold text-muted">{p.name}</span>}
                <ul className="flex flex-col gap-2">
                  {p.items.map((i) => {
                    const st = liveState(i, now);
                    const href = i.exam_id ? `/exams/${i.exam_id}` : `/routine/${p.slug}?week=${i.week_no}#item-${i.id}`;
                    const topics = i.syllabus.flatMap((s) => s.topics).map(nameOf);
                    return (
                      <li key={i.id}>
                        <Link href={href} className="flex flex-col gap-1.5 rounded-2xl border border-line p-3.5 text-ink transition hover:border-navy hover:text-ink">
                          <span className="flex flex-wrap items-center justify-between gap-2">
                            <span className={`rounded-md px-2 py-0.5 text-xs font-bold ${i.kind === "weekly" ? "bg-amber-soft text-amber" : "bg-navy-soft text-navy"}`}>{itemBadge(i)}</span>
                            <StatePill state={st} done={i.me?.done} />
                          </span>
                          <strong className="line-clamp-2 text-[14.5px] leading-snug">{i.title}</strong>
                          {topics.length > 0 && <span className="line-clamp-1 text-xs text-muted">{topics.slice(0, 4).join(", ")}{topics.length > 4 ? ` +${bn(topics.length - 4)}` : ""}</span>}
                          <span className="text-xs text-muted">
                            {i.date !== today && `${i.weekday_bn ?? fmtDay(i.date)}, `}
                            {fmtTime(i.starts_at)}–{fmtTime(i.ends_at)}, {bn(i.question_count)} প্রশ্ন, {bn(i.duration_minutes)} মিনিট
                          </span>
                          {i.me?.last_attempt && (
                            <span className="text-xs font-semibold text-ok">
                              আপনার স্কোর: {bn(i.me.last_attempt.score)}/{bn(i.me.last_attempt.total_marks)}
                            </span>
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
        </div>
      )}
    </section>
  );
}

/** One line about how a routine runs: daily window and the weekly test. */
export function planSummary(p: ExamPlan) {
  const daily = p.daily.question_count ? `প্রতিদিন ${fmtHm(p.daily.opens)}–${fmtHm(p.daily.closes)} বিষয়ভিত্তিক ${bn(p.daily.question_count)} প্রশ্ন` : "";
  const weekly = p.weekly.weekday_bn ? `${p.weekly.weekday_bn} ${fmtHm(p.weekly.time)} সাপ্তাহিক মডেল টেস্ট` : "";
  return [daily, weekly].filter(Boolean).join(", ");
}
