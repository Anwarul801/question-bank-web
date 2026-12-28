"use client";

import { useNow } from "@/lib/use-now";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon, type IconName } from "@/components/ui/Icon";
import { bn } from "@/lib/bn";
import { accuracy, answeredCount, dayKey, dueReviews, mistakes, streak } from "@/lib/progress";
import { GOAL_CHOICES, useDailyGoal } from "./goal";
import { useProgress } from "./ProgressProvider";
import { readLast, type LastStudy } from "./spot";
import { useActiveTrack } from "@/components/track/TrackProvider";

const DAYS = ["রবি", "সোম", "মঙ্গল", "বুধ", "বৃহঃ", "শুক্র", "শনি"];

function Ring({ value, done, size = 92 }: { value: number; done: boolean; size?: number }) {
  const r = (size - 10) / 2;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true" className="-rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,.16)" strokeWidth={8} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={done ? "#6EE7A8" : "#FFC56B"}
        strokeWidth={8}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - Math.min(1, Math.max(0, value)))}
        className="transition-[stroke-dashoffset] duration-700 ease-out"
      />
    </svg>
  );
}

function Tile({ href, icon, value, label, tone }: { href: string; icon: IconName; value: string; label: string; tone: string }) {
  return (
    <Link href={href} className="group flex items-center gap-3 rounded-2xl border border-line bg-surface p-3 text-ink transition hover:border-navy hover:text-ink">
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tone}`}>
        <Icon name={icon} size={19} />
      </span>
      <span className="flex min-w-0 flex-col">
        <strong className="font-display text-xl leading-tight">{value}</strong>
        <span className="truncate text-[13px] text-muted">{label}</span>
      </span>
    </Link>
  );
}

/**
 * Study summary for the dashboard / home: today's count against the daily goal, streak, accuracy,
 * reviews due, mistakes, bookmarks, and links to those pages. `compact` stacks it for a narrow column.
 */
export function StudyStats({ compact = false, className = "" }: { compact?: boolean; className?: string }) {
  const { progress, ready } = useProgress();
  const [goal, setGoal] = useDailyGoal();
  const [picking, setPicking] = useState(false);
  const [last, setLast] = useState<LastStudy | null>(null);
  const trackId = useActiveTrack().id;

  // Only a place in the current track (another track picked: the old place would open the old track's list).
  useEffect(() => {
    setLast(readLast(trackId));
  }, [trackId]);

  const now = useNow();
  const today = now && progress.todayDate === dayKey(now) ? progress.today : 0;
  const left = Math.max(0, goal - today);
  const days = streak(progress);
  const acc = Math.round(accuracy(progress) * 100);
  const due = dueReviews(progress).length;
  const wrong = mistakes(progress).length;
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now ?? 0);
    d.setDate(d.getDate() - (6 - i));
    return { key: dayKey(d), name: DAYS[d.getDay()], on: progress.days.includes(dayKey(d)), today: i === 6 };
  });

  return (
    <section aria-label="পড়াশোনার অগ্রগতি" className={`flex flex-col gap-3 ${className}`}>
      <div className="relative overflow-hidden rounded-2xl bg-deep p-5 text-white">
        <div aria-hidden="true" className="pointer-events-none absolute -right-14 -top-16 h-48 w-48 rounded-full bg-white/5" />
        <div className={`relative flex gap-4 ${compact ? "flex-col" : "flex-col sm:flex-row sm:items-center"}`}>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setPicking(!picking)}
              aria-label="প্রতিদিনের লক্ষ্য বদলান"
              className="relative flex shrink-0 items-center justify-center rounded-full"
            >
              <Ring value={goal ? today / goal : 0} done={left === 0} />
              <span className="absolute flex flex-col items-center leading-none">
                {left === 0 ? (
                  <Icon name="check" size={26} stroke={3} className="text-[#6EE7A8]" />
                ) : (
                  <>
                    <strong className="font-display text-2xl">{bn(today)}</strong>
                    <span className="mt-0.5 text-[11px] text-white/70">/{bn(goal)}</span>
                  </>
                )}
              </span>
            </button>
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="text-[13px] font-semibold text-white/70">আজকের লক্ষ্য</span>
              <strong className="text-lg leading-snug">{!ready ? "…" : left === 0 ? "আজকের লক্ষ্য পূরণ হয়েছে!" : `আর ${bn(left)}টি প্রশ্ন বাকি`}</strong>
              <span className="flex items-center gap-1.5 text-sm text-white/80">
                <Icon name="bolt" size={15} className="text-[#FFC56B]" />
                টানা {bn(days)} দিন পড়ছেন
              </span>
            </div>
          </div>
          <div className={`flex flex-col gap-2 ${compact ? "" : "sm:ml-auto"}`}>
            <div className="flex gap-1.5" aria-label="গত ৭ দিন">
              {week.map((d) => (
                <span key={d.key} className="flex flex-col items-center gap-1">
                  <span
                    title={d.on ? "পড়েছেন" : "পড়েননি"}
                    className={`flex h-7 w-7 items-center justify-center rounded-full text-[11px] ${
                      d.on ? "bg-[#6EE7A8] text-deep" : d.today ? "border border-dashed border-white/50" : "bg-white/10"
                    }`}
                  >
                    {d.on && <Icon name="check" size={13} stroke={3} />}
                  </span>
                  <span className={`text-[10.5px] ${d.today ? "font-bold text-white" : "text-white/60"}`}>{d.name}</span>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <Link href="/practice" className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-white px-3.5 text-sm font-bold text-deep hover:text-deep">
                <Icon name="play" size={14} />
                প্র্যাকটিস
              </Link>
              <Link
                href={last ? "/questions?resume=1" : "/questions"}
                className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/30 px-3.5 text-sm font-bold text-white hover:text-white"
              >
                <Icon name="book" size={14} />
                {last ? "যেখানে ছিলেন" : "পড়া শুরু"}
              </Link>
            </div>
          </div>
        </div>
        {picking && (
          <div className="relative mt-4 flex flex-col gap-2 rounded-2xl bg-white/10 p-3">
            <span className="text-sm font-semibold">প্রতিদিন কয়টি প্রশ্ন সমাধান করবেন?</span>
            <div className="flex gap-2">
              {GOAL_CHOICES.map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-pressed={goal === n}
                  onClick={() => {
                    setGoal(n);
                    setPicking(false);
                  }}
                  className={`h-10 flex-1 rounded-xl text-sm font-bold ${goal === n ? "bg-white text-deep" : "bg-white/10 text-white hover:bg-white/20"}`}
                >
                  {bn(n)}টি
                </button>
              ))}
            </div>
            <span className="text-xs text-white/70">আনুমানিক {bn(Math.ceil(goal * 0.6))} মিনিট/দিন</span>
          </div>
        )}
      </div>

      <div className={`grid gap-2.5 ${compact ? "grid-cols-2" : "grid-cols-2 md:grid-cols-4"}`}>
        <Tile href="/review" icon="redo" value={bn(due)} label={due ? "আজ রিভিউ বাকি" : "রিভিউ বাকি নেই"} tone="bg-amber-soft text-amber" />
        <Tile href="/mistakes" icon="alert" value={bn(wrong)} label="ভুলগুলো" tone="bg-brand-soft text-brand" />
        <Tile href="/bookmarks" icon="bookmark" value={bn(progress.bookmarks.length)} label="বুকমার্ক" tone="bg-navy-soft text-navy" />
        <Tile href="/practice" icon="target" value={`${bn(acc)}%`} label={`নির্ভুল, ${bn(answeredCount(progress))}টি উত্তর`} tone="bg-ok-soft text-ok" />
      </div>

      <Link
        href="/syllabus"
        className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3 text-ink transition hover:border-navy hover:text-ink"
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy-soft text-navy">
          <Icon name="chart" size={19} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <strong className="text-[15px]">সিলেবাস ও প্রশ্ন বিশ্লেষণ</strong>
          <span className="truncate text-[13px] text-muted">কোন বিষয়-টপিক থেকে কত প্রশ্ন আসে, কোনটা খুব গুরুত্বপূর্ণ</span>
        </span>
        <Icon name="chevRight" size={18} className="text-muted" />
      </Link>
    </section>
  );
}
