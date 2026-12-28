"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Pill } from "@/components/account/shared";
import { useAuth } from "@/components/auth/AuthProvider";
import { dhakaDate, fmtDay, fmtHm, fmtTime, itemBadge, liveState, nameOf, planSummary, StatePill, subjectName, SyllabusList } from "@/components/exam/Routine";
import { useActiveTrack } from "@/components/track/TrackProvider";
import { Icon } from "@/components/ui/Icon";
import { btn, Empty, ErrorBox, ExamSelect, FilterAside, FilterBlock, LoginNote, PageBody, PageHead, Skeleton } from "@/components/ui/kit";
import { bn } from "@/lib/bn";
import { api } from "@/lib/client";
import type { ExamPlan, ExamPlanDetail, RoutineItem, RoutineWeek } from "@/lib/types";
import { UrlSync } from "@/lib/url-sync";
import { useNow } from "@/lib/use-now";

/**
 * Exam routine: the track's routines, a week at a time. Each day lists its exams (subject › topics › questions, the
 * time window, state, my score). An exam already made opens its exam page; one still to come opens what to read.
 * URL: /routine?plan=slug&week=n, or /routine/{slug}?week=n.
 */
export function RoutineView({ slug: fixedSlug }: { slug?: string }) {
  const track = useActiveTrack();
  const { user } = useAuth();
  const now = useNow();
  const [plans, setPlans] = useState<ExamPlan[] | null>(null);
  const [plansError, setPlansError] = useState<string | null>(null);
  const [slug, setSlug] = useState<string | null>(fixedSlug ?? null);
  const [week, setWeek] = useState<number | null>(null);
  const [detail, setDetail] = useState<ExamPlanDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const fromUrl = useRef<{ plan: string | null; week: number | null }>({ plan: null, week: null });

  // routines of the track (only the newest answer counts: a slower one for the old track is dropped)
  const plansReq = useRef(0);
  const slugRef = useRef(slug);
  useEffect(() => {
    slugRef.current = slug;
  }, [slug]);
  const loadPlans = useCallback(() => {
    const n = ++plansReq.current;
    setPlans(null);
    setPlansError(null);
    api<ExamPlan[]>("exam-plans", { query: { track_id: track.id } })
      .then((list) => {
        if (n !== plansReq.current) return;
        setPlans(list);
        const cur = slugRef.current;
        const want = fromUrl.current.plan;
        const next = fixedSlug
          ? (cur ?? fixedSlug)
          : cur && list.some((p) => p.slug === cur)
            ? cur
            : want && list.some((p) => p.slug === want)
              ? want
              : (list[0]?.slug ?? null);
        // Another track picked whose routines do not include the one on screen: drop the old routine's week.
        if (cur && next !== cur) {
          setDetail(null);
          setWeek(null);
          setOpen(null);
        }
        setSlug(next);
      })
      .catch((e) => n === plansReq.current && setPlansError((e as Error).message));
  }, [track.id, fixedSlug]);

  useEffect(() => {
    loadPlans();
  }, [loadPlans]);

  // one week of the chosen routine
  const req = useRef(0);
  const loaded = useRef<string | null>(null); // "slug:week:user" on screen (a week picked from the answer is not asked again)
  const uid = user?.id ?? 0; // signed in / out: the learner's own scores in the routine change, so ask again
  const loadWeek = useCallback(async () => {
    if (!slug || (week && loaded.current === `${slug}:${week}:${uid}`)) return;
    const n = ++req.current;
    setLoading(true);
    setError(null);
    try {
      const d = await api<ExamPlanDetail>(`exam-plans/${encodeURIComponent(slug)}`, { query: week ? { week } : {} });
      if (n !== req.current) return;
      // no week asked: the API sends this week and the next; keep this one
      const w = week ?? d.current_week;
      loaded.current = `${slug}:${w}:${uid}`;
      if (!week) {
        d.calendar = d.calendar.filter((c) => c.week_no === w);
        setWeek(w);
      }
      setDetail(d);
    } catch (e) {
      if (n === req.current) setError((e as Error).message);
    } finally {
      if (n === req.current) setLoading(false);
    }
  }, [slug, week, uid]);

  useEffect(() => {
    loadWeek();
  }, [loadWeek]);

  // keep the address shareable
  useEffect(() => {
    if (!slug || !week) return;
    const path = fixedSlug ? `/routine/${encodeURIComponent(slug)}` : "/routine";
    const qs = new URLSearchParams(fixedSlug ? { week: String(week) } : { plan: slug, week: String(week) });
    const next = `${path}?${qs}${location.hash}`;
    if (next !== location.pathname + location.search + location.hash) history.replaceState(history.state, "", next);
  }, [slug, week, fixedSlug]);

  // a link to one exam (#item-12): open it and scroll to it
  useEffect(() => {
    if (!detail) return;
    const m = /^#item-(\d+)$/.exec(location.hash);
    if (!m) return;
    const id = Number(m[1]);
    if (!detail.calendar.some((w) => w.days.some((d) => d.items.some((i) => i.id === id)))) return;
    setOpen(id);
    requestAnimationFrame(() => document.getElementById(`item-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" }));
  }, [detail]);

  const choosePlan = (s: string) => {
    if (s === slug) return;
    setDetail(null);
    setWeek(null);
    setOpen(null);
    setSlug(s);
  };
  const plan: ExamPlan | null = detail ?? plans?.find((p) => p.slug === slug) ?? null;
  const shown: RoutineWeek | undefined = detail?.calendar.find((w) => w.week_no === week) ?? detail?.calendar[0];
  const today = now ? dhakaDate(now) : null;

  return (
    <>
      <UrlSync
        onChange={(sp) => {
          const w = Number(sp.get("week"));
          fromUrl.current = { plan: sp.get("plan"), week: Number.isInteger(w) && w > 0 ? w : null };
          if (fromUrl.current.week) setWeek((cur) => (cur === fromUrl.current.week ? cur : fromUrl.current.week));
          const p = sp.get("plan");
          if (!fixedSlug && p) setSlug((cur) => (cur === p ? cur : p));
        }}
      />
      <div className="print:hidden">
        <PageHead
          icon="calendar"
          title="পরীক্ষার রুটিন"
          sub="কোন দিন কোন বিষয়ের কোন টপিক থেকে পরীক্ষা, আগে থেকেই দেখে প্রস্তুতি নিন।"
          action={
            shown ? (
              <button type="button" onClick={() => window.print()} className={btn.ghost}>
                <Icon name="download" size={16} />
                এই সপ্তাহের রুটিন প্রিন্ট
              </button>
            ) : undefined
          }
        />
      </div>
      <PageBody
        aside={
          <div className="contents print:hidden">
            <FilterAside label="রুটিন বাছাই">
              <ExamSelect />
              {plans && plans.length > 1 && (
                <FilterBlock title="রুটিন">
                  <div className="flex flex-col gap-1.5">
                    {plans.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        aria-pressed={p.slug === slug}
                        onClick={() => choosePlan(p.slug)}
                        className={`flex flex-col items-start gap-0.5 rounded-xl border px-3 py-2.5 text-left transition ${
                          p.slug === slug ? "border-navy bg-navy-soft" : "border-line bg-surface hover:border-navy"
                        }`}
                      >
                        <strong className="text-[14px] leading-snug">{p.name}</strong>
                        <span className="text-xs text-muted">{p.track ? nameOf(p.track) : ""}</span>
                      </button>
                    ))}
                  </div>
                </FilterBlock>
              )}
              {plan && <PlanFacts p={plan} />}
              <FilterBlock title="যেভাবে চলে">
                <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm leading-relaxed text-muted">
                  <li>প্রতিদিন প্রতিটি বিষয়ের আলাদা ছোট পরীক্ষা, সারাদিন খোলা থাকে</li>
                  <li>টপিকগুলো ক্রমানুসারে আসে, তাই আগের দিনই পরের দিনের পড়া দেখে নিন</li>
                  <li>সপ্তাহ শেষে ওই সপ্তাহের সব টপিক মিলিয়ে পূর্ণাঙ্গ মডেল টেস্ট</li>
                </ul>
              </FilterBlock>
              {!user && <LoginNote text="লগইন করলে প্রতিটি দিনের পরীক্ষার স্কোর রুটিনেই দেখতে পাবেন।" />}
            </FilterAside>
          </div>
        }
      >
        {plansError && <ErrorBox text={plansError} onRetry={loadPlans} />}
        {!plansError && plans === null && !fixedSlug && <Skeleton rows={3} />}

        {plans && plans.length === 0 && !fixedSlug && (
          <Empty
            title={`${track.name} এর রুটিন এখনো প্রকাশ হয়নি`}
            sub="রুটিন প্রকাশ হলেই এখানে প্রতিদিনের বিষয় আর টপিক দেখতে পাবেন। ততক্ষণ মডেল টেস্ট দিন।"
            action={
              <Link href="/exams" className={btn.navy}>
                মডেল টেস্ট দিন
              </Link>
            }
          />
        )}

        {plan && (
          <section aria-label="রুটিনের সারাংশ" className="flex flex-col gap-4 rounded-2xl bg-deep p-5 text-white shadow-[0_24px_48px_-24px_rgba(10,47,85,.6)] md:p-6 print:hidden">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex min-w-0 flex-col gap-1">
                <span className="text-[13px] font-semibold text-white/70">{plan.track ? nameOf(plan.track) : "রুটিন"}</span>
                <h2 className="font-display text-2xl font-bold leading-snug md:text-[28px]">{plan.name}</h2>
                <span className="text-sm text-white/80">{planSummary(plan)}</span>
              </div>
              <div className="flex flex-col items-end gap-1 text-right">
                <span className="text-xs text-white/70">চলছে</span>
                <strong className="font-display text-2xl">
                  {bn(plan.current_week)}/{bn(plan.weeks)} সপ্তাহ
                </strong>
                <span className="text-xs text-white/70">
                  {fmtDay(plan.starts_on)} – {fmtDay(plan.ends_on, true)}
                </span>
              </div>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-white/15" aria-hidden="true">
              <div className="h-full rounded-full bg-white" style={{ width: `${Math.min(100, (plan.current_week / Math.max(1, plan.weeks)) * 100)}%` }} />
            </div>
          </section>
        )}

        {plan && week && <WeekPicker plan={plan} week={week} onWeek={(w) => {
              setOpen(null);
              setWeek(w);
            }} />}

        {error && <ErrorBox text={error} onRetry={loadWeek} />}
        {loading && !detail && <Skeleton rows={3} />}

        {detail && shown && (
          <>
            <div className={`flex flex-col gap-4 print:hidden ${loading ? "opacity-60" : ""}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-xl font-bold">
                  {bn(shown.week_no)} নম্বর সপ্তাহ
                  {shown.week_no === detail.current_week && <span className="ml-2 align-middle text-sm font-semibold text-brand">এই সপ্তাহ</span>}
                </h2>
                <span className="text-sm text-muted">
                  {fmtDay(shown.from)} – {fmtDay(shown.to)}
                </span>
              </div>
              {shown.days.map((d) => (
                <section key={d.date} aria-label={`${d.weekday_bn ?? ""} ${fmtDay(d.date)}`} className="flex flex-col gap-2.5 md:flex-row md:gap-4">
                  <div className={`flex shrink-0 items-center gap-2 md:w-[104px] md:flex-col md:items-start md:gap-0.5 md:pt-3 ${d.date === today ? "text-brand" : "text-ink"}`}>
                    <strong className="text-[15px]">{d.weekday_bn}</strong>
                    <span className={`text-[13px] ${d.date === today ? "font-semibold" : "text-muted"}`}>{fmtDay(d.date)}</span>
                    {d.date === today && <Pill tone="brand">আজ</Pill>}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-2.5">
                    {d.items.map((i) => (
                      <ItemCard key={i.id} i={i} now={now} open={open === i.id} onToggle={() => setOpen(open === i.id ? null : i.id)} signedIn={!!user} />
                    ))}
                  </div>
                </section>
              ))}
            </div>
            <PrintWeek plan={detail} week={shown} />
          </>
        )}

        {detail && !shown && !loading && <Empty title="এই সপ্তাহে কোনো পরীক্ষা নেই" sub="অন্য সপ্তাহ বেছে নিন।" />}
      </PageBody>
    </>
  );
}

function PlanFacts({ p }: { p: ExamPlan }) {
  const rows: [string, string][] = [
    ["দৈনিক পরীক্ষা", p.daily.question_count ? `${fmtHm(p.daily.opens)}–${fmtHm(p.daily.closes)}, ${bn(p.daily.question_count)} প্রশ্ন, ${bn(p.daily.duration_minutes)} মিনিট` : "নেই"],
    [
      "সাপ্তাহিক মডেল টেস্ট",
      p.weekly.weekday_bn
        ? `${p.weekly.weekday_bn} ${fmtHm(p.weekly.time)}${p.weekly.question_count ? `, ${bn(p.weekly.question_count)} প্রশ্ন` : ""}${p.weekly.duration_minutes ? `, ${bn(p.weekly.duration_minutes)} মিনিট` : ""}`
        : "নেই",
    ],
    ["নেগেটিভ মার্কিং", p.negative_mark ? `প্রতি ভুলে ${bn(p.negative_mark)}` : "নেই"],
  ];
  return (
    <FilterBlock title="এই রুটিন">
      <dl className="flex flex-col gap-2 text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="flex flex-col">
            <dt className="text-xs text-muted">{k}</dt>
            <dd className="leading-snug">{v}</dd>
          </div>
        ))}
        {p.weekly.pattern && (
          <div className="flex flex-col">
            <dt className="text-xs text-muted">মডেল টেস্টের প্যাটার্ন</dt>
            <dd className="leading-snug">{p.weekly.pattern}</dd>
          </div>
        )}
      </dl>
      {p.access === "premium" && <Pill tone="amber" className="self-start">প্রিমিয়াম</Pill>}
      {p.subjects.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {p.subjects.map((s) => (
            <Link key={s.id} href={`/questions?subject_id=${s.id}&type=mcq`} className="rounded-md bg-bg px-2 py-1 text-[13px] text-ink hover:text-navy">
              {nameOf(s)}
            </Link>
          ))}
        </div>
      )}
    </FilterBlock>
  );
}

function WeekPicker({ plan, week, onWeek }: { plan: ExamPlan; week: number; onWeek: (w: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('[aria-current="true"]')?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [week]);
  const weeks = Array.from({ length: Math.max(1, plan.weeks) }, (_, i) => i + 1);
  return (
    <nav aria-label="সপ্তাহ বাছাই" className="flex items-center gap-2 print:hidden">
      <button type="button" aria-label="আগের সপ্তাহ" disabled={week <= 1} onClick={() => onWeek(week - 1)} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-surface disabled:opacity-40">
        <Icon name="chevLeft" size={18} stroke={2.4} />
      </button>
      <div ref={ref} className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto py-1">
        {weeks.map((w) => (
          <button
            key={w}
            type="button"
            aria-current={w === week ? "true" : undefined}
            onClick={() => onWeek(w)}
            className={`flex min-h-10 shrink-0 flex-col items-center justify-center rounded-xl border px-3 text-[13px] transition ${
              w === week ? "border-navy bg-navy font-semibold text-surface" : w === plan.current_week ? "border-brand bg-surface text-brand" : "border-line bg-surface hover:border-navy"
            }`}
          >
            সপ্তাহ {bn(w)}
          </button>
        ))}
      </div>
      <button type="button" aria-label="পরের সপ্তাহ" disabled={week >= plan.weeks} onClick={() => onWeek(week + 1)} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-surface disabled:opacity-40">
        <Icon name="chevRight" size={18} stroke={2.4} />
      </button>
    </nav>
  );
}

function ItemCard({ i, now, open, onToggle, signedIn }: { i: RoutineItem; now: Date | null; open: boolean; onToggle: () => void; signedIn: boolean }) {
  const st = liveState(i, now);
  const weekly = i.kind === "weekly";
  const topics = i.syllabus.flatMap((s) => s.topics.map((t) => ({ ...t, subject_id: s.subject_id })));
  const last = i.me?.last_attempt;
  return (
    <article
      id={`item-${i.id}`}
      className={`flex scroll-mt-28 flex-col gap-3 rounded-xl border bg-surface p-4 transition ${open ? "border-navy" : "border-line"} ${weekly ? "border-l-4 border-l-amber" : ""}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
          <span className={`rounded-md px-2 py-0.5 ${weekly ? "bg-amber-soft text-amber" : "bg-navy-soft text-navy"}`}>{itemBadge(i)}</span>
          {weekly && i.syllabus.length > 0 && <span className="text-muted">{bn(i.syllabus.length)}টি বিষয়</span>}
        </span>
        <StatePill state={st} done={i.me?.done} />
      </div>
      <h3 className="text-[16.5px] font-bold leading-snug">{i.title}</h3>
      {topics.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {topics.slice(0, weekly ? 6 : 8).map((t) => (
            <span key={`${t.subject_id}-${t.id}`} className="rounded-md bg-bg px-2 py-0.5 text-[13px]">
              {nameOf(t)}
            </span>
          ))}
          {topics.length > (weekly ? 6 : 8) && <span className="px-1 py-0.5 text-[13px] text-muted">আরও {bn(topics.length - (weekly ? 6 : 8))}টি</span>}
        </div>
      )}
      <span className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted">
        <span className="flex items-center gap-1">
          <Icon name="clock" size={14} />
          {fmtTime(i.starts_at)} – {fmtTime(i.ends_at)}
        </span>
        <span>{bn(i.question_count)}টি প্রশ্ন</span>
        <span>{bn(i.duration_minutes)} মিনিট</span>
      </span>
      {last && (
        <span className="text-[13px] font-semibold text-ok">
          আপনার স্কোর: {bn(last.score)}/{bn(last.total_marks)}
        </span>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {i.exam_id ? (
          <Link href={`/exams/${i.exam_id}`} className={st === "running" && !i.me?.done ? btn.primary : btn.outline}>
            {i.me?.done ? "পরীক্ষা ও ফলাফল দেখুন" : st === "running" ? "পরীক্ষা দিন" : st === "ended" ? "প্রশ্ন দেখুন" : "বিস্তারিত দেখুন"}
          </Link>
        ) : (
          st !== "ended" && <span className="text-[13px] text-muted">পরীক্ষাটি {st === "running" ? "শীঘ্রই" : "নির্ধারিত দিনে"} খুলবে</span>
        )}
        <button type="button" aria-expanded={open} onClick={onToggle} className={btn.ghost}>
          কী পড়বেন
          <Icon name="chevron" size={14} stroke={2.4} className={open ? "rotate-180" : ""} />
        </button>
        {!signedIn && i.exam_id && st === "running" && <span className="text-xs text-muted">স্কোর সেভ রাখতে লগইন করুন</span>}
      </div>
      {open && (
        <div className="flex flex-col gap-3 border-t border-line pt-3">
          <span className="text-sm font-bold">এই পরীক্ষার সিলেবাস</span>
          <SyllabusList syllabus={i.syllabus} />
        </div>
      )}
    </article>
  );
}

/** A plain table of the week, only on paper. */
function PrintWeek({ plan, week }: { plan: ExamPlan; week: RoutineWeek }) {
  return (
    <div className="routine-print hidden print:block">
      <h1 className="text-2xl font-bold">{plan.name}</h1>
      <p className="mb-3 text-sm">
        {plan.track ? `${nameOf(plan.track)}, ` : ""}
        {bn(week.week_no)} নম্বর সপ্তাহ ({fmtDay(week.from)} – {fmtDay(week.to, true)}). {planSummary(plan)}
      </p>
      <table className="w-full border-collapse text-left text-[12px]">
        <thead>
          <tr>
            <th className="border border-black px-2 py-1">দিন</th>
            <th className="border border-black px-2 py-1">পরীক্ষা</th>
            <th className="border border-black px-2 py-1">বিষয় ও টপিক</th>
            <th className="border border-black px-2 py-1">প্রশ্ন / সময়</th>
          </tr>
        </thead>
        <tbody>
          {week.days.flatMap((d) =>
            d.items.map((i, k) => (
              <tr key={i.id} className="break-inside-avoid">
                {k === 0 && (
                  <td rowSpan={d.items.length} className="border border-black px-2 py-1 align-top">
                    <strong>{d.weekday_bn}</strong>
                    <br />
                    {fmtDay(d.date)}
                  </td>
                )}
                <td className="border border-black px-2 py-1 align-top">
                  <strong>{itemBadge(i)}</strong>
                  <br />
                  {i.title}
                </td>
                <td className="border border-black px-2 py-1 align-top">
                  {i.syllabus.map((s) => (
                    <div key={s.subject_id}>
                      <strong>{subjectName(s)}</strong> ({bn(s.question_count)}): {s.topics.map(nameOf).join(", ") || "—"}
                    </div>
                  ))}
                </td>
                <td className="border border-black px-2 py-1 align-top whitespace-nowrap">
                  {bn(i.question_count)} প্রশ্ন, {bn(i.duration_minutes)} মিনিট
                  <br />
                  {fmtTime(i.starts_at)} – {fmtTime(i.ends_at)}
                </td>
              </tr>
            )),
          )}
        </tbody>
      </table>
    </div>
  );
}
