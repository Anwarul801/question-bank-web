"use client";

import Link from "next/link";
import { Column, MoreButton, num2, Pill, usePaged } from "@/components/account/shared";
import { RequireLogin } from "@/components/auth/RequireLogin";
import { fmtDate } from "@/components/exam/ExamCardView";
import { Icon } from "@/components/ui/Icon";
import { btn, Empty, ErrorBox, PageHead, Skeleton } from "@/components/ui/kit";
import { bn } from "@/lib/bn";
import type { AttemptRow } from "@/lib/types";

const MODE: Record<string, string> = { live: "লাইভ", model_test: "মডেল টেস্ট", practice: "অনুশীলন" };

export function AttemptsView() {
  return (
    <RequireLogin title="আপনার পরীক্ষা ও ফলাফল দেখতে লগইন করুন">
      <PageHead icon="chart" title="আমার পরীক্ষা ও ফলাফল" sub="দেওয়া সব পরীক্ষা, নম্বর আর সমাধান এক জায়গায়।" />
      <Column>
        <List />
      </Column>
    </RequireLogin>
  );
}

function Ring({ ratio }: { ratio: number }) {
  const r = 18;
  const c = 2 * Math.PI * r;
  const color = ratio >= 0.6 ? "var(--ok)" : ratio >= 0.4 ? "var(--amber)" : "var(--brand)";
  return (
    <svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true" className="shrink-0 -rotate-90">
      <circle cx="24" cy="24" r={r} fill="none" stroke="var(--line)" strokeWidth="5" />
      <circle cx="24" cy="24" r={r} fill="none" stroke={color} strokeWidth="5" strokeLinecap="round" strokeDasharray={`${c * ratio} ${c}`} />
    </svg>
  );
}

function List() {
  const p = usePaged<AttemptRow>("me/attempts", { per_page: 20 });
  return (
    <>
      {p.error && <ErrorBox text={p.error} onRetry={p.retry} />}
      {p.items.map((a) => {
        const running = a.status === "in_progress";
        const ratio = a.score !== null && a.total_marks > 0 ? Math.min(1, Math.max(0, a.score / a.total_marks)) : null;
        const href = running ? `/exams/${a.exam.id}` : `/result/${a.attempt_id}`;
        return (
          <Link key={a.attempt_id} href={href} className="group flex items-center gap-4 rounded-[20px] border border-line bg-surface p-4 text-ink transition hover:border-navy md:p-5">
            {ratio !== null ? (
              <div className="relative flex items-center justify-center">
                <Ring ratio={ratio} />
                <span className="absolute text-[11px] font-bold">{bn(Math.round(ratio * 100))}%</span>
              </div>
            ) : (
              <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${running ? "bg-amber-soft text-amber" : "bg-navy-soft text-navy"}`}>
                <Icon name={running ? "play" : "clock"} size={22} />
              </span>
            )}
            <span className="flex min-w-0 flex-1 flex-col gap-1">
              <strong className="line-clamp-2 leading-snug">{a.exam.title ?? "পরীক্ষা"}</strong>
              <span className="flex flex-wrap items-center gap-2 text-[13px] text-muted">
                {a.exam.mode && <span className="rounded-md bg-bg px-1.5 py-0.5">{MODE[a.exam.mode] ?? a.exam.mode}</span>}
                {fmtDate(a.submitted_at ?? a.started_at)}
              </span>
            </span>
            <span className="flex shrink-0 flex-col items-end gap-1">
              {running ? (
                <Pill tone="amber">চলছে · আবার শুরু</Pill>
              ) : a.score !== null ? (
                <strong className="font-display text-xl text-navy">
                  {num2(a.score)}
                  <span className="text-sm font-semibold text-muted"> / {num2(a.total_marks)}</span>
                </strong>
              ) : (
                <Pill tone="muted">ফলাফল বাকি</Pill>
              )}
              <span className="text-xs font-semibold text-navy opacity-0 transition group-hover:opacity-100">{running ? "চালিয়ে যান →" : "ফলাফল দেখুন →"}</span>
            </span>
          </Link>
        );
      })}
      {p.loading && <Skeleton rows={p.items.length ? 1 : 3} />}
      {!p.loading && !p.error && p.items.length === 0 && <Empty title="এখনো কোনো পরীক্ষা দেননি" sub="মডেল টেস্ট বা লাইভ পরীক্ষা দিলে ফলাফল এখানে জমা থাকবে।" action={<Link href="/exams" className={btn.primary}>নতুন টেস্ট দিন</Link>} />}
      <MoreButton loading={p.loading} hasMore={p.hasMore} onMore={p.more} />
    </>
  );
}
