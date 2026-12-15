"use client";

import { useNow } from "@/lib/use-now";
import Link from "next/link";
import { IdsStudy } from "@/components/study/IdsStudy";
import { useProgress } from "@/components/study/ProgressProvider";
import { Icon } from "@/components/ui/Icon";
import { bn } from "@/lib/bn";
import { dayNo, dueReviews, REVIEW_GAPS } from "@/lib/progress";

const GAP_TEXT = REVIEW_GAPS.map((g) => `${bn(g)} দিন`).join(" → ");

/**
 * আজকের রিভিউ (app ReviewScreen): wrong answers come back after 1, then 3, then 7 days.
 * A right answer moves a question to the next box; a wrong one starts it again tomorrow.
 */
export function ReviewView() {
  const { progress } = useProgress();
  const now = useNow();
  const t = now ? dayNo(now) : Infinity;
  const upcoming = Object.values(progress.reviews).filter((r) => r[1] > t);
  const tomorrow = upcoming.filter((r) => r[1] === t + 1).length;

  return (
    <IdsStudy
      icon="redo"
      title="আজকের রিভিউ"
      sub={`ভুল করা প্রশ্ন ফিরে আসে ${GAP_TEXT} পরে। ঠিক উত্তর দিলে পরের ধাপে যায়, ভুল হলে আবার কাল।`}
      pick={dueReviews}
      defaultMode="practice"
      modes={false}
      emptyTitle="আজ রিভিউ করার কিছু নেই"
      emptySub={
        upcoming.length
          ? `সামনে ${bn(upcoming.length)}টি প্রশ্ন রিভিউর অপেক্ষায়${tomorrow ? `, কাল ${bn(tomorrow)}টি` : ""}। ততক্ষণ নতুন প্রশ্ন পড়ুন।`
          : "প্র্যাকটিসে ভুল উত্তর দিলে প্রশ্নটি নির্দিষ্ট দিন পর রিভিউতে ফিরে আসবে, যাতে ভালোভাবে মনে থাকে।"
      }
      top={(list) => {
        // Answered in this round: no longer due today.
        const done = list.filter((q) => !(progress.reviews[q.id] && progress.reviews[q.id][1] <= t)).length;
        const pctDone = list.length ? Math.round((done / list.length) * 100) : 0;
        const finished = list.length > 0 && done === list.length;
        return (
          <div className={`flex flex-col gap-3 rounded-[20px] border p-4 ${finished ? "border-ok bg-ok-soft" : "border-line bg-surface"}`}>
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <strong className="flex items-center gap-2 text-[15px]">
                {finished && <Icon name="check" size={18} stroke={3} className="text-ok" />}
                {finished ? "আজকের রিভিউ শেষ!" : "আজকের রিভিউ"}
              </strong>
              <span className="text-muted">
                <strong className="text-ink">{bn(done)}</strong>/{bn(list.length)} হয়েছে
              </span>
            </div>
            <span className="block h-2 overflow-hidden rounded-full bg-bg" aria-hidden="true">
              <span className="block h-full rounded-full bg-ok transition-[width] duration-500" style={{ width: `${pctDone}%` }} />
            </span>
            <div className="flex flex-wrap gap-1.5 text-xs">
              {REVIEW_GAPS.map((g, i) => {
                const n = list.filter((q) => progress.reviews[q.id]?.[0] === i && progress.reviews[q.id][1] <= t).length;
                return (
                  <span key={g} className="rounded-full bg-bg px-2.5 py-1 text-muted">
                    ধাপ {bn(i + 1)} ({bn(g)} দিন): <strong className="text-ink">{bn(n)}</strong>
                  </span>
                );
              })}
              {tomorrow > 0 && <span className="rounded-full bg-amber-soft px-2.5 py-1 text-amber">কাল আসবে {bn(tomorrow)}টি</span>}
            </div>
            {finished && (
              <div className="flex flex-wrap gap-2">
                <Link href="/practice" className="inline-flex h-10 items-center rounded-xl bg-navy px-4 text-sm font-semibold text-surface hover:text-surface">
                  নতুন প্রশ্নে প্র্যাকটিস
                </Link>
                <Link href="/mistakes" className="inline-flex h-10 items-center rounded-xl border border-line bg-surface px-4 text-sm font-semibold">
                  সব ভুল দেখুন
                </Link>
              </div>
            )}
          </div>
        );
      }}
    />
  );
}
