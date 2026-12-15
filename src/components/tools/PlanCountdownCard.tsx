"use client";

import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { bn } from "@/lib/bn";
import { bnDate } from "./shared";
import { daysLeft, useStudyPlan } from "./studyPlan";

/** Countdown to the learner's exam for the home / dashboard; asks to set a date when there is no plan. */
export function PlanCountdownCard({ className = "" }: { className?: string }) {
  const plan = useStudyPlan();
  if (plan === undefined) return null;
  const base = `group flex items-center gap-4 rounded-[20px] border border-line bg-surface p-4.5 text-ink transition hover:border-navy hover:text-ink hover:shadow-sm ${className}`;

  if (!plan)
    return (
      <Link href="/tools/planner" className={base}>
        <span className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-navy-soft text-navy">
          <Icon name="calendar" size={24} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <strong className="text-[16px]">পরীক্ষার তারিখ সেট করুন</strong>
          <span className="text-[13.5px] text-muted">প্রতিদিন কতগুলো প্রশ্ন পড়লে সময়মতো শেষ হবে, হিসাব করে দেব</span>
        </span>
        <Icon name="chevRight" size={18} className="text-muted transition group-hover:translate-x-0.5" />
      </Link>
    );

  const d = daysLeft(plan);
  const urgent = d <= 7;
  return (
    <Link href="/tools/planner" className={base}>
      <span className={`flex w-[72px] shrink-0 flex-col items-center rounded-2xl py-2.5 ${urgent ? "bg-brand-soft text-brand" : "bg-navy-soft text-navy"}`}>
        <span className="text-[26px] font-bold leading-none tabular-nums">{bn(Math.max(d, 0))}</span>
        <span className="mt-1 text-[11.5px] font-bold">দিন বাকি</span>
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <strong className="truncate text-[17px]">{plan.exam}</strong>
        <span className="text-[13.5px] text-muted">{d < 0 ? "পরীক্ষা হয়ে গেছে · নতুন তারিখ দিন" : `পরীক্ষা: ${bnDate(plan.date)}`}</span>
      </span>
      <Icon name="chevRight" size={18} className="text-muted transition group-hover:translate-x-0.5" />
    </Link>
  );
}
