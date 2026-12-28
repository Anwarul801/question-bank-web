"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { copyText, Pill, timeLeft } from "@/components/account/shared";
import type { MyJob } from "@/components/account/types";
import { useAuth } from "@/components/auth/AuthProvider";
import { RequireLogin } from "@/components/auth/RequireLogin";
import { fmtDate } from "@/components/exam/ExamCardView";
import { TodayRoutine } from "@/components/exam/Routine";
import { ActivityHeatmap, MasteryBars, ScoreTrend, Sparkline, type MasteryRow, type TrendPoint } from "@/components/student/charts";
import { GOAL_CHOICES, useDailyGoal } from "@/components/study/goal";
import { useProgress } from "@/components/study/ProgressProvider";
import { readLast, type LastStudy } from "@/components/study/spot";
import { daysLeft, useStudyPlan } from "@/components/tools/studyPlan";
import { useActiveTrack } from "@/components/track/TrackProvider";
import { Icon, type IconName } from "@/components/ui/Icon";
import { bn } from "@/lib/bn";
import { api, apiPage } from "@/lib/client";
import { useFreeMode } from "@/lib/config";
import { accuracy, answeredCount, correctCount, dayKey, dueReviews, mistakes, streak } from "@/lib/progress";
import type { AttemptRow, ExamCard, Notification, TrackDetail } from "@/lib/types";
import { useNow } from "@/lib/use-now";

/** Student dashboard: today, how it is going, what comes next. Data loads in parallel; each card waits on its own. */
export function DashboardView() {
  return (
    <RequireLogin title="ড্যাশবোর্ড দেখতে লগইন করুন" sub="আপনার পড়ার অগ্রগতি, পরীক্ষার ফলাফল, লাইভ পরীক্ষা আর চাকরির শেষ তারিখ এক জায়গায় দেখবেন।">
      <Dashboard />
    </RequireLogin>
  );
}

type Load<T> = T | null | "error";

function Dashboard() {
  const { user } = useAuth();
  const track = useActiveTrack();
  const { progress, ready } = useProgress();
  const now = useNow();
  const [attempts, setAttempts] = useState<Load<AttemptRow[]>>(null);
  const [live, setLive] = useState<Load<ExamCard[]>>(null);
  const [jobs, setJobs] = useState<Load<MyJob[]>>(null);
  const [notes, setNotes] = useState<Load<Notification[]>>(null);
  const [subjects, setSubjects] = useState<Load<TrackDetail["subjects"]>>(null);

  useEffect(() => {
    apiPage<AttemptRow>("me/attempts", { query: { per_page: 50 } })
      .then((r) => setAttempts(r.data))
      .catch(() => setAttempts("error"));
    apiPage<MyJob>("me/jobs", { query: { per_page: 30 } })
      .then((r) => setJobs(r.data))
      .catch(() => setJobs("error"));
    apiPage<Notification>("notifications", { query: { per_page: 5 } })
      .then((r) => setNotes(r.data))
      .catch(() => setNotes("error"));
  }, []);

  // Another track picked: only the newest track's answers are shown (a slower answer for the old one is dropped).
  useEffect(() => {
    if (!track.id) return;
    let live = true;
    apiPage<ExamCard>("exams", { query: { mode: "live", when: "current", track_id: track.id, per_page: 3 } })
      .then((r) => live && setLive(r.data))
      .catch(() => live && setLive("error"));
    api<TrackDetail>(`tracks/${track.id}`)
      .then((t) => live && setSubjects(t.subjects))
      .catch(() => live && setSubjects("error"));
    return () => {
      live = false;
    };
  }, [track.id]);

  // Scored tests, oldest → newest.
  const scored = useMemo<TrendPoint[]>(
    () =>
      (Array.isArray(attempts) ? attempts : [])
        .filter((a) => a.score !== null && a.total_marks > 0)
        .map((a) => ({
          id: a.attempt_id,
          title: a.exam.title ?? "পরীক্ষা",
          date: fmtDate(a.submitted_at ?? a.started_at, false),
          at: a.submitted_at ?? a.started_at,
          pct: ((a.score ?? 0) / a.total_marks) * 100,
          score: `${bn(Math.round((a.score ?? 0) * 100) / 100)}/${bn(a.total_marks)}`,
        }))
        .sort((a, b) => a.at.localeCompare(b.at)),
    [attempts],
  );

  const mastery = useMemo<MasteryRow[]>(() => {
    if (!Array.isArray(subjects)) return [];
    return subjects
      .filter((s) => (s.mcq || s.questions) > 0)
      .map((s) => {
        const ids = new Set([...(progress.topics[`subject:${s.id}`] ?? []), ...(progress.topics[`subject:${s.id}@mcq`] ?? [])]);
        let answered = 0;
        let correct = 0;
        for (const id of ids)
          if (id in progress.answers) {
            answered++;
            if (progress.answers[id]) correct++;
          }
        return { id: s.id, name: s.name_bn || s.name, total: s.mcq || s.questions, seen: ids.size, answered, correct };
      })
      .sort((a, b) => b.seen / b.total - a.seen / a.total || b.total - a.total);
  }, [subjects, progress]);

  if (!user) return null;
  return (
    <div className="flex flex-col gap-6">
      <Hero name={user.name} now={now} trackId={track.id} trackName={track.name} chosen={track.chosen} />
      <Kpis scored={scored} now={now} />
      {/* phones / tablets: today's list right after the numbers (desktop: top of the right column) */}
      <div className="xl:hidden">
        <Today live={Array.isArray(live) ? live : []} jobs={Array.isArray(jobs) ? jobs : []} verified={user.email_verified} />
      </div>

      <div className="grid grid-cols-1 gap-6 2xl:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_330px]">
        <div className="flex min-w-0 flex-col gap-6">
          <Card
            title="পারফরম্যান্স ট্রেন্ড"
            sub={scored.length ? `শেষ ${bn(Math.min(12, scored.length))}টি পরীক্ষার স্কোর (%)` : "পরীক্ষা দিলে এখানে স্কোরের ধারা দেখবেন"}
            action={{ href: "/account/attempts", label: "সব ফলাফল" }}
          >
            {attempts === null ? (
              <div className="h-[230px] animate-pulse rounded-xl bg-bg" />
            ) : scored.length ? (
              <ScoreTrend points={scored.slice(-12)} />
            ) : (
              <EmptyMini icon="chart" text="এখনো কোনো পরীক্ষার ফল প্রকাশ হয়নি।" cta={{ href: "/exams", label: "প্রথম মডেল টেস্ট দিন" }} />
            )}
          </Card>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <Card title="পড়ার ধারাবাহিকতা" sub="যেদিন অন্তত একটি প্রশ্নের উত্তর দিয়েছেন">
              <ActivityHeatmap days={ready ? progress.days : []} now={now} />
            </Card>
            <Card title="বিষয়ভিত্তিক দক্ষতা" sub={`${track.name}, প্রশ্ন ব্যাংকের কতটা পড়েছেন`} action={{ href: "/syllabus", label: "বিশ্লেষণ" }}>
              {subjects === null ? (
                <div className="h-[200px] animate-pulse rounded-xl bg-bg" />
              ) : mastery.length ? (
                <MasteryList rows={mastery} />
              ) : (
                <EmptyMini icon="book" text="এই ট্র্যাকের বিষয় পাওয়া যায়নি।" cta={{ href: "/questions", label: "প্রশ্ন ব্যাংক" }} />
              )}
            </Card>
          </div>

          <RecentResults attempts={attempts} />
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          <div className="hidden xl:block">
            <Today live={Array.isArray(live) ? live : []} jobs={Array.isArray(jobs) ? jobs : []} verified={user.email_verified} />
          </div>
          <TodayRoutine trackId={track.id} />
          <LiveCard live={live} />
          <JobsCard jobs={jobs} />
          <PlanCard />
          <NotesCard notes={notes} />
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- pieces */

function Card({ title, sub, action, children, className = "" }: { title: string; sub?: string; action?: { href: string; label: string }; children: React.ReactNode; className?: string }) {
  return (
    <section aria-label={title} className={`flex min-w-0 flex-col gap-4 rounded-2xl border border-line bg-surface p-5 shadow-[0_1px_2px_rgba(11,27,51,.03)] ${className}`}>
      <header className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="text-[17px] font-bold leading-snug">{title}</h2>
          {sub && <p className="text-[13px] leading-snug text-muted">{sub}</p>}
        </div>
        {action && (
          <Link href={action.href} className="flex shrink-0 items-center gap-1 text-[13px] font-semibold text-navy">
            {action.label}
            <Icon name="chevRight" size={14} stroke={2.4} />
          </Link>
        )}
      </header>
      {children}
    </section>
  );
}

function EmptyMini({ icon, text, cta }: { icon: IconName; text: string; cta?: { href: string; label: string } }) {
  return (
    <div className="flex flex-col items-center gap-2.5 rounded-2xl border border-dashed border-line px-4 py-8 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-bg text-muted">
        <Icon name={icon} size={20} />
      </span>
      <span className="text-sm text-muted">{text}</span>
      {cta && (
        <Link href={cta.href} className="inline-flex h-9 items-center rounded-xl bg-navy px-3.5 text-[13px] font-semibold text-surface hover:text-surface">
          {cta.label}
        </Link>
      )}
    </div>
  );
}

function greet(now: Date | null) {
  if (!now) return "স্বাগতম";
  const h = now.getHours();
  if (h < 5) return "শুভ রাত্রি";
  if (h < 12) return "শুভ সকাল";
  if (h < 16) return "শুভ দুপুর";
  if (h < 19) return "শুভ বিকেল";
  return "শুভ সন্ধ্যা";
}

function GoalRing({ value, size = 128, done }: { value: number; size?: number; done: boolean }) {
  const r = (size - 12) / 2;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} aria-hidden="true" className="-rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,.14)" strokeWidth={10} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={done ? "#6EE7A8" : "#FFC56B"}
        strokeWidth={10}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - Math.min(1, Math.max(0, value)))}
        className="transition-[stroke-dashoffset] duration-1000 ease-out"
      />
    </svg>
  );
}

function Hero({ name, now, trackId, trackName, chosen }: { name: string; now: Date | null; trackId: number | null; trackName: string; chosen: boolean }) {
  const { progress, ready } = useProgress();
  const [goal, setGoal] = useDailyGoal();
  const [picking, setPicking] = useState(false);
  const [last, setLast] = useState<LastStudy | null>(null);
  const plan = useStudyPlan();
  useEffect(() => setLast(readLast(trackId)), [trackId]); // another track picked: its old place no longer applies

  const today = now && progress.todayDate === dayKey(now) ? progress.today : 0;
  const left = Math.max(0, goal - today);
  const due = dueReviews(progress).length;
  const days = streak(progress);
  const examIn = plan ? daysLeft(plan) : null;
  const first = name.trim().split(/\s+/)[0] || name;

  return (
    <section aria-label="আজকের সারসংক্ষেপ" className="relative overflow-hidden rounded-2xl bg-deep text-white shadow-[0_24px_48px_-24px_rgba(10,47,85,.6)]">
      <div aria-hidden="true" className="absolute -right-24 -top-32 h-[380px] w-[380px] rounded-full bg-[radial-gradient(circle,rgba(76,150,220,.45),transparent_62%)]" />
      <div aria-hidden="true" className="absolute -bottom-40 left-1/3 h-[300px] w-[300px] rounded-full bg-[radial-gradient(circle,rgba(208,26,58,.22),transparent_65%)]" />
      <div className="relative flex flex-col gap-6 p-6 md:flex-row md:items-center md:p-8">
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <span className="text-[13px] font-semibold text-[#C9D8EA]">{now ? now.toLocaleDateString("bn-BD", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : " "}</span>
          <div className="flex flex-col gap-1.5">
            <h1 className="font-display text-[28px] font-bold leading-tight md:text-[36px]">
              {greet(now)}, {first}!
            </h1>
            <p className="max-w-xl text-[15px] leading-relaxed text-[#D7E3F1]">
              {!ready
                ? "আপনার অগ্রগতি লোড হচ্ছে…"
                : left === 0
                  ? `আজকের লক্ষ্য পূরণ হয়েছে, দারুণ!${due ? ` এখন ${bn(due)}টি রিভিউ সেরে নিন।` : " চাইলে একটা মডেল টেস্ট দিয়ে নিজেকে যাচাই করুন।"}`
                  : `আজ আর ${bn(left)}টি প্রশ্ন সমাধান করলেই লক্ষ্য পূরণ।${due ? ` ${bn(due)}টি রিভিউও অপেক্ষায় আছে।` : ""}`}
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-[13px]">
            <Link href="/#pick" className="flex h-8 items-center gap-1.5 rounded-full bg-white/10 px-3 font-semibold text-white ring-1 ring-white/15 hover:bg-white/15 hover:text-white">
              <Icon name="target" size={14} />
              {chosen ? trackName : "পরীক্ষা বাছাই করুন"}
              {chosen && <span className="border-l border-white/30 pl-1.5 underline underline-offset-2">বদলান</span>}
            </Link>
            <span className="flex h-8 items-center gap-1.5 rounded-full bg-white/10 px-3 font-semibold ring-1 ring-white/15">
              <Icon name="bolt" size={14} className="text-[#FFC56B]" />
              টানা {bn(days)} দিন
            </span>
            {plan && examIn !== null && examIn >= 0 ? (
              <Link href="/tools/planner" className={`flex h-8 items-center gap-1.5 rounded-full px-3 font-semibold ring-1 hover:text-white ${examIn <= 7 ? "bg-red/90 ring-red" : "bg-white/10 ring-white/15 hover:bg-white/15"} text-white`}>
                <Icon name="calendar" size={14} />
                {plan.exam}: {examIn === 0 ? "আজ" : `${bn(examIn)} দিন বাকি`}
              </Link>
            ) : (
              plan === null && (
                <Link href="/tools/planner" className="flex h-8 items-center gap-1.5 rounded-full border border-dashed border-white/35 px-3 font-semibold text-[#D7E3F1] hover:text-white">
                  <Icon name="calendar" size={14} />
                  পরীক্ষার তারিখ যোগ করুন
                </Link>
              )
            )}
          </div>
          <div className="flex flex-wrap gap-2.5 pt-1">
            <Link href="/practice?start=1" className="inline-flex h-11 items-center gap-2 rounded-xl bg-white px-5 font-bold text-deep shadow-[0_8px_20px_-8px_rgba(0,0,0,.5)] hover:text-deep">
              <Icon name="play" size={15} />
              আজকের পড়া শুরু
            </Link>
            {last && (
              <Link href="/questions?resume=1" className="inline-flex h-11 max-w-full items-center gap-2 rounded-xl bg-white/10 px-4 font-semibold text-white ring-1 ring-white/25 hover:bg-white/15 hover:text-white">
                <Icon name="book" size={16} />
                <span className="truncate">যেখানে থেমেছিলেন{last.label ? `: ${last.label}` : ""}</span>
              </Link>
            )}
            {due > 0 && (
              <Link href="/review" className="inline-flex h-11 items-center gap-2 rounded-xl bg-white/10 px-4 font-semibold text-white ring-1 ring-white/25 hover:bg-white/15 hover:text-white">
                <Icon name="redo" size={16} />
                রিভিউ ({bn(due)})
              </Link>
            )}
          </div>
        </div>

        <div className="relative grid shrink-0 grid-cols-[auto_1fr] items-center gap-x-4 gap-y-1 rounded-2xl bg-white/[.06] px-5 py-4 ring-1 ring-white/10 md:flex md:flex-col md:gap-2 md:self-center md:px-6 md:py-5">
          <span className="col-start-2 row-start-1 self-end text-[12px] font-bold tracking-wide text-[#C9D8EA]">আজকের লক্ষ্য</span>
          <button type="button" onClick={() => setPicking(!picking)} aria-expanded={picking} aria-label={`আজ ${bn(today)}/${bn(goal)}টি প্রশ্ন। লক্ষ্য বদলাতে চাপুন`} className="relative col-start-1 row-span-2 row-start-1 flex items-center justify-center rounded-full">
            <GoalRing value={goal ? today / goal : 0} done={left === 0} />
            <span className="absolute flex flex-col items-center leading-none">
              {left === 0 ? (
                <Icon name="check" size={34} stroke={3} className="text-[#6EE7A8]" />
              ) : (
                <>
                  <strong className="font-display text-[34px]">{bn(today)}</strong>
                  <span className="mt-1 text-xs text-[#C9D8EA]">/ {bn(goal)} প্রশ্ন</span>
                </>
              )}
            </span>
          </button>
          <button type="button" onClick={() => setPicking(!picking)} className="col-start-2 row-start-2 self-start justify-self-start text-xs font-semibold text-[#C9D8EA] underline-offset-2 hover:underline md:justify-self-auto">
            লক্ষ্য বদলান
          </button>
          {picking && (
            <div className="absolute right-0 top-full z-20 mt-2 flex w-[230px] flex-col gap-2 rounded-2xl border border-line bg-surface p-3 text-ink shadow-card">
              <span className="text-[13px] font-semibold">প্রতিদিন কয়টি প্রশ্ন?</span>
              <div className="grid grid-cols-4 gap-1.5">
                {GOAL_CHOICES.map((g) => (
                  <button
                    key={g}
                    type="button"
                    aria-pressed={goal === g}
                    onClick={() => {
                      setGoal(g);
                      setPicking(false);
                    }}
                    className={`h-9 rounded-lg text-sm font-bold ${goal === g ? "bg-navy text-surface" : "bg-bg hover:bg-navy-soft"}`}
                  >
                    {bn(g)}
                  </button>
                ))}
              </div>
              <span className="text-xs text-muted">আনুমানিক {bn(Math.ceil(goal * 0.6))} মিনিট/দিন</span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function Kpi({ icon, tone, label, value, sub, children }: { icon: IconName; tone: string; label: string; value: string; sub?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-3 rounded-2xl border border-line bg-surface p-4.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13.5px] font-semibold text-muted">{label}</span>
        <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${tone}`}>
          <Icon name={icon} size={18} />
        </span>
      </div>
      <div className="flex items-end justify-between gap-2">
        <strong className="font-display text-[30px] leading-none">{value}</strong>
        {children}
      </div>
      {sub && <span className="text-[12.5px] leading-snug text-muted">{sub}</span>}
    </div>
  );
}

function Kpis({ scored, now }: { scored: TrendPoint[]; now: Date | null }) {
  const { progress } = useProgress();
  const answered = answeredCount(progress);
  const right = correctCount(progress);
  const acc = Math.round(accuracy(progress) * 100);
  const today = now && progress.todayDate === dayKey(now) ? progress.today : 0;
  const days = streak(progress);

  const pcts = scored.map((s) => s.pct);
  const avg = pcts.length ? Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length) : null;
  const recent = pcts.slice(-5);
  const before = pcts.slice(-10, -5);
  const delta = recent.length && before.length ? Math.round(recent.reduce((a, b) => a + b, 0) / recent.length - before.reduce((a, b) => a + b, 0) / before.length) : null;

  const week = now
    ? Array.from({ length: 7 }, (_, i) => {
        const d = new Date(now);
        d.setDate(d.getDate() - i);
        return progress.days.includes(dayKey(d));
      }).filter(Boolean).length
    : 0;

  return (
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      <Kpi icon="check" tone="bg-navy-soft text-navy" label="মোট সমাধান" value={bn(answered)} sub={`আজ ${bn(today)}টি প্রশ্ন`} />
      <Kpi icon="target" tone="bg-ok-soft text-ok" label="নির্ভুলতা" value={`${bn(acc)}%`} sub={answered ? `${bn(right)} ঠিক, ${bn(answered - right)} ভুল` : "প্র্যাকটিস করলে হিসাব শুরু হবে"}>
        <span className="mb-1 h-2 w-16 overflow-hidden rounded-full bg-ok-soft" aria-hidden="true">
          <span className="block h-full rounded-full bg-ok" style={{ width: `${acc}%` }} />
        </span>
      </Kpi>
      <Kpi
        icon="chart"
        tone="bg-amber-soft text-amber"
        label="গড় স্কোর"
        value={avg === null ? "—" : `${bn(avg)}%`}
        sub={
          delta === null ? (
            `${bn(scored.length)}টি পরীক্ষার ফল`
          ) : (
            <span className="flex items-center gap-1">
              <span className={`inline-flex items-center gap-0.5 font-bold ${delta >= 0 ? "text-ok" : "text-brand"}`}>
                <Icon name="arrow" size={12} stroke={2.6} className={delta >= 0 ? "-rotate-45" : "rotate-45"} />
                {delta >= 0 ? "+" : "−"}
                {bn(Math.abs(delta))}%
              </span>
              আগের ৫টির তুলনায়
            </span>
          )
        }
      >
        <Sparkline values={pcts.slice(-10)} width={80} height={30} />
      </Kpi>
      <Kpi icon="bolt" tone="bg-brand-soft text-brand" label="টানা পড়া" value={`${bn(days)} দিন`} sub={`এই সপ্তাহে ${bn(week)}/৭ দিন পড়েছেন`} />
    </div>
  );
}

function MasteryList({ rows }: { rows: MasteryRow[] }) {
  const [all, setAll] = useState(false);
  const shown = all ? rows : rows.slice(0, 5);
  return (
    <div className="flex flex-col gap-3">
      <MasteryBars rows={shown} />
      {rows.length > 5 && (
        <button type="button" onClick={() => setAll(!all)} className="self-start text-[13px] font-semibold text-navy">
          {all ? "কম দেখান" : `আরও ${bn(rows.length - 5)}টি বিষয়`}
        </button>
      )}
    </div>
  );
}

function RecentResults({ attempts }: { attempts: Load<AttemptRow[]> }) {
  const rows = Array.isArray(attempts) ? attempts.slice(0, 6) : [];
  return (
    <Card title="সাম্প্রতিক পরীক্ষা" sub="মডেল টেস্ট আর লাইভ পরীক্ষার ফলাফল" action={{ href: "/account/attempts", label: "সব দেখুন" }}>
      {attempts === null ? (
        <div className="h-40 animate-pulse rounded-xl bg-bg" />
      ) : attempts === "error" ? (
        <span className="text-sm text-muted">ফলাফল আনা যায়নি। পাতাটি আবার খুলে দেখুন।</span>
      ) : rows.length === 0 ? (
        <EmptyMini icon="clock" text="এখনো কোনো পরীক্ষা দেননি।" cta={{ href: "/exams", label: "মডেল টেস্ট দিন" }} />
      ) : (
        <ul className="-mx-2 flex flex-col">
          {rows.map((a) => {
            const open = a.status === "in_progress";
            const pct = a.score !== null && a.total_marks ? Math.round((a.score / a.total_marks) * 100) : null;
            return (
              <li key={a.attempt_id}>
                <Link href={open ? `/exams/${a.exam.id}` : `/result/${a.attempt_id}`} className="group flex items-center gap-3 rounded-xl px-2 py-2.5 text-ink hover:bg-bg hover:text-ink">
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${a.exam.mode === "live" ? "bg-brand-soft text-brand" : "bg-navy-soft text-navy"}`}>
                    <Icon name={a.exam.mode === "live" ? "live" : "clock"} size={18} />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <strong className="truncate text-[14.5px] font-semibold group-hover:text-navy">{a.exam.title ?? "পরীক্ষা"}</strong>
                    <span className="text-xs text-muted">{fmtDate(a.submitted_at ?? a.started_at, false)}</span>
                  </span>
                  {open ? (
                    <Pill tone="amber">চলছে, শেষ করুন</Pill>
                  ) : pct === null ? (
                    <Pill tone="muted">ফলের অপেক্ষায়</Pill>
                  ) : (
                    <span className="flex w-[124px] shrink-0 flex-col items-end gap-1">
                      <span className="text-[13px] tabular-nums">
                        <strong>{bn(Math.round((a.score ?? 0) * 100) / 100)}</strong>
                        <span className="text-muted">/{bn(a.total_marks)}</span>
                        <span className="ml-1.5 font-bold">{bn(pct)}%</span>
                      </span>
                      <span className="h-1.5 w-full overflow-hidden rounded-full bg-navy-soft" aria-hidden="true">
                        <span className="block h-full rounded-full bg-navy" style={{ width: `${Math.max(2, pct)}%` }} />
                      </span>
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

type Task = { icon: IconName; title: string; sub: string; href: string; done: boolean; urgent?: boolean };

function Today({ live, jobs, verified }: { live: ExamCard[]; jobs: MyJob[]; verified: boolean }) {
  const { progress, ready } = useProgress();
  const [goal] = useDailyGoal();
  const now = useNow();
  const today = now && progress.todayDate === dayKey(now) ? progress.today : 0;
  const due = dueReviews(progress).length;
  const wrong = mistakes(progress).length;

  const tasks: Task[] = [
    { icon: "target", title: `আজ ${bn(goal)}টি প্রশ্ন সমাধান`, sub: today >= goal ? "লক্ষ্য পূরণ হয়েছে" : `${bn(today)}/${bn(goal)} হয়েছে`, href: "/practice?start=1", done: today >= goal },
  ];
  if (due) tasks.push({ icon: "redo", title: `${bn(due)}টি প্রশ্ন রিভিউ করুন`, sub: "ভুল করা প্রশ্ন আবার ফিরে এসেছে", href: "/review", done: false });
  const running = live.find((e) => e.state === "running");
  if (running) tasks.push({ icon: "live", title: running.title, sub: running.me?.registered === false && running.registration_required ? "লাইভ চলছে, রেজিস্ট্রেশন দরকার" : "লাইভ পরীক্ষা চলছে, এখনই দিন", href: `/exams/${running.id}`, done: false, urgent: true });
  const soon = now
    ? jobs.filter((j) => j.next && new Date(j.next.at).getTime() - now.getTime() < 7 * 86400000 && new Date(j.next.at) > now).sort((a, b) => a.next!.at.localeCompare(b.next!.at))[0]
    : undefined;
  if (soon?.next) tasks.push({ icon: "job", title: `${soon.next.label}: ${soon.circular.title}`, sub: timeLeft(soon.next.at), href: "/jobs", done: false, urgent: true });
  if (wrong && tasks.length < 5) tasks.push({ icon: "alert", title: `${bn(Math.min(wrong, 10))}টি ভুল ঠিক করুন`, sub: `মোট ${bn(wrong)}টি ভুল জমা আছে`, href: "/mistakes", done: false });
  if (!verified) tasks.push({ icon: "mail", title: "ই-মেইল যাচাই করুন", sub: "পাসওয়ার্ড ভুলে গেলে লাগবে", href: "/account/profile", done: false });
  const doneN = tasks.filter((t) => t.done).length;

  return (
    <Card title="আজকের করণীয়" sub={ready ? `${bn(tasks.length)}টির মধ্যে ${bn(doneN)}টি সম্পন্ন` : " "}>
      <ul className="-mx-1 flex flex-col gap-1">
        {tasks.map((t) => (
          <li key={t.title}>
            <Link href={t.href} className="group flex items-center gap-3 rounded-xl px-1 py-2 text-ink hover:bg-bg hover:text-ink">
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                  t.done ? "bg-ok text-white" : t.urgent ? "bg-brand-soft text-brand" : "bg-bg text-muted ring-1 ring-inset ring-line"
                }`}
              >
                <Icon name={t.done ? "check" : t.icon} size={16} stroke={t.done ? 3 : 2} />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <strong className={`truncate text-[14px] font-semibold ${t.done ? "text-muted line-through decoration-1" : "group-hover:text-navy"}`}>{t.title}</strong>
                <span className={`truncate text-xs ${t.urgent ? "font-semibold text-brand" : "text-muted"}`}>{t.sub}</span>
              </span>
              {!t.done && <Icon name="chevRight" size={16} className="shrink-0 text-muted" />}
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function LiveCard({ live }: { live: Load<ExamCard[]> }) {
  useNow(); // re-render after mount so countdowns use the browser clock
  return (
    <Card title="লাইভ পরীক্ষা" sub="চলমান আর আসন্ন" action={{ href: "/live-exams", label: "সব" }}>
      {live === null ? (
        <div className="h-28 animate-pulse rounded-xl bg-bg" />
      ) : !Array.isArray(live) || live.length === 0 ? (
        <EmptyMini icon="live" text="এই মুহূর্তে কোনো লাইভ পরীক্ষা নেই।" cta={{ href: "/exams", label: "মডেল টেস্ট দিন" }} />
      ) : (
        <ul className="flex flex-col gap-2.5">
          {live.map((e) => {
            const running = e.state === "running";
            return (
              <li key={e.id}>
                <Link href={`/exams/${e.id}`} className="flex flex-col gap-2 rounded-2xl border border-line p-3.5 text-ink transition hover:border-navy hover:text-ink">
                  <span className="flex items-center justify-between gap-2">
                    {running ? (
                      <span className="flex items-center gap-1.5 text-xs font-bold text-brand">
                        <span className="relative flex h-2 w-2">
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red opacity-60" />
                          <span className="relative inline-flex h-2 w-2 rounded-full bg-red" />
                        </span>
                        এখন চলছে
                      </span>
                    ) : (
                      <span className="text-xs font-bold text-navy">{e.starts_at ? timeLeft(e.starts_at).replace("বাকি", "পরে শুরু") : "আসন্ন"}</span>
                    )}
                    {e.me?.registered ? <Pill tone="ok">রেজিস্টার্ড</Pill> : e.registration_required ? <Pill tone="amber">রেজিস্ট্রেশন</Pill> : null}
                  </span>
                  <strong className="line-clamp-2 text-[14.5px] leading-snug">{e.title}</strong>
                  <span className="text-xs text-muted">
                    {fmtDate(e.starts_at)}, {bn(e.questions_count)} প্রশ্ন, {bn(e.duration_minutes)} মিনিট
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

function JobsCard({ jobs }: { jobs: Load<MyJob[]> }) {
  const now = useNow();
  const list = Array.isArray(jobs) && now ? jobs.filter((j) => j.next && new Date(j.next.at) > now).sort((a, b) => a.next!.at.localeCompare(b.next!.at)).slice(0, 3) : [];
  return (
    <Card title="চাকরির শেষ তারিখ" sub="ফলো করা সার্কুলারের পরের ধাপ" action={{ href: "/jobs", label: "সব" }}>
      {jobs === null || !now ? (
        <div className="h-24 animate-pulse rounded-xl bg-bg" />
      ) : list.length === 0 ? (
        <EmptyMini icon="job" text={Array.isArray(jobs) && jobs.length ? "সামনে কোনো তারিখ নেই।" : "কোনো সার্কুলার ফলো করছেন না।"} cta={{ href: "/circulars", label: "সার্কুলার দেখুন" }} />
      ) : (
        <ul className="-mx-1 flex flex-col">
          {list.map((j) => {
            const d = Math.ceil((new Date(j.next!.at).getTime() - now.getTime()) / 86400000);
            return (
              <li key={j.circular.id}>
                <Link href={`/circulars/${j.circular.slug}`} className="group flex items-center gap-3 rounded-xl px-1 py-2 text-ink hover:bg-bg hover:text-ink">
                  <span className={`flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl leading-none ${d <= 3 ? "bg-brand-soft text-brand" : "bg-navy-soft text-navy"}`}>
                    <strong className="font-display text-lg">{bn(d)}</strong>
                    <span className="text-[10px] font-semibold">দিন</span>
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <strong className="truncate text-[14px] font-semibold group-hover:text-navy">{j.circular.title}</strong>
                    <span className="truncate text-xs text-muted">
                      {j.next!.label}, {fmtDate(j.next!.at, false)}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

function PlanCard() {
  const { user } = useAuth();
  const now = useNow();
  const [copied, setCopied] = useState(false);
  const freeMode = useFreeMode();
  if (!user) return null;
  const sub = user.subscriptions[0];
  const left = sub && now ? Math.max(0, Math.ceil((new Date(sub.ends_at).getTime() - now.getTime()) / 86400000)) : null;

  return (
    <section aria-label="প্ল্যান ও পয়েন্ট" className="flex flex-col overflow-hidden rounded-2xl border border-line bg-surface">
      {user.is_premium ? (
        <div className="flex flex-col gap-2 bg-gradient-to-br from-[#FFF4DB] to-[#FFE9C2] p-5 text-[#3a2a00] dark:from-[#33270c] dark:to-[#2a200a] dark:text-ink">
          <span className="flex items-center gap-2 text-sm font-bold">
            <Icon name="star" size={16} className="text-[#C27C00]" />
            প্রিমিয়াম সদস্য
          </span>
          <strong className="text-lg leading-snug">{sub?.package ?? "প্রিমিয়াম"}</strong>
          {sub && (
            <span className="text-[13px] opacity-80">
              {fmtDate(sub.ends_at, false)} পর্যন্ত{left !== null ? `, ${bn(left)} দিন বাকি` : ""}
            </span>
          )}
          <Link href="/account/subscriptions" className="mt-1 self-start text-[13px] font-bold text-[#8A5A00] dark:text-amber">
            পেমেন্ট ও মেয়াদ →
          </Link>
        </div>
      ) : freeMode ? null : (
        <Link href="/pricing" className="group flex flex-col gap-2 bg-deep p-5 text-white hover:text-white">
          <span className="flex items-center gap-2 text-sm font-bold text-[#FFC56B]">
            <Icon name="star" size={16} />
            প্রিমিয়াম নিন
          </span>
          <strong className="text-lg leading-snug">পুরো প্রস্তুতি, কোনো বাধা ছাড়া</strong>
          <span className="text-[13px] text-[#C9D8EA]">সব মডেল টেস্ট, বিজ্ঞাপন ছাড়া পড়া আর বিস্তারিত রিপোর্ট।</span>
          <span className="mt-1 inline-flex h-10 items-center justify-center gap-1.5 self-start rounded-xl bg-white px-4 text-sm font-bold text-deep">
            প্ল্যান দেখুন <Icon name="arrow" size={14} stroke={2.4} className="transition group-hover:translate-x-0.5" />
          </span>
        </Link>
      )}
      <div className="flex items-center gap-3 p-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-soft text-amber">
          <Icon name="gift" size={20} />
        </span>
        <Link href="/account/points" className="flex min-w-0 flex-1 flex-col text-ink hover:text-ink">
          <strong className="text-[15px]">{bn(user.points)} পয়েন্ট</strong>
          <span className="truncate text-xs text-muted">{user.referral_code ? `রেফারেল কোড: ${user.referral_code}` : "প্রশ্ন পাঠিয়ে পয়েন্ট জিতুন"}</span>
        </Link>
        {user.referral_code && (
          <button
            type="button"
            onClick={async () => {
              if (await copyText(user.referral_code!)) {
                setCopied(true);
                setTimeout(() => setCopied(false), 1600);
              }
            }}
            className="h-9 shrink-0 rounded-lg border border-line px-3 text-[13px] font-semibold"
          >
            {copied ? "কপি হয়েছে" : "কপি"}
          </button>
        )}
      </div>
    </section>
  );
}

function NotesCard({ notes }: { notes: Load<Notification[]> }) {
  return (
    <Card title="নোটিফিকেশন" action={{ href: "/notifications", label: "সব" }}>
      {notes === null ? (
        <div className="h-24 animate-pulse rounded-xl bg-bg" />
      ) : !Array.isArray(notes) || notes.length === 0 ? (
        <span className="text-sm text-muted">নতুন কোনো নোটিফিকেশন নেই।</span>
      ) : (
        <ul className="-mx-1 flex flex-col">
          {notes.slice(0, 4).map((n) => (
            <li key={n.id}>
              <Link href="/notifications" className="flex gap-3 rounded-xl px-1 py-2 text-ink hover:bg-bg hover:text-ink">
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read ? "bg-line" : "bg-red"}`} aria-label={n.read ? "পড়া হয়েছে" : "নতুন"} />
                <span className="flex min-w-0 flex-col">
                  <strong className={`line-clamp-1 text-[14px] ${n.read ? "font-medium" : "font-bold"}`}>{n.title}</strong>
                  <span className="line-clamp-1 text-xs text-muted">{n.body}</span>
                  <span className="text-[11px] text-muted">{fmtDate(n.created_at)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
