"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { card, clock, Column, Pill } from "@/components/account/shared";
import type { FullResult } from "@/components/account/types";
import { RequireLogin } from "@/components/auth/RequireLogin";
import { fmtDate } from "@/components/exam/ExamCardView";
import { ResultView } from "@/components/exam/TestRunner";
import { Icon } from "@/components/ui/Icon";
import { btn, ErrorBox, PageHead, Skeleton } from "@/components/ui/kit";
import { bn } from "@/lib/bn";
import { api } from "@/lib/client";

function cheer(pct: number) {
  if (pct >= 80) return "অসাধারণ! দারুণ প্রস্তুতি";
  if (pct >= 60) return "খুব ভালো! এভাবেই চালিয়ে যান";
  if (pct >= 40) return "ভালো চেষ্টা, আরেকটু অনুশীলন করুন";
  return "হাল ছাড়বেন না, ভুলগুলো দেখে নিন";
}

export function ResultPageView({ id }: { id: string }) {
  return (
    <RequireLogin title="ফলাফল দেখতে লগইন করুন">
      <Inner id={id} />
    </RequireLogin>
  );
}

function Inner({ id }: { id: string }) {
  const router = useRouter();
  const [r, setR] = useState<FullResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    api<FullResult>(`attempts/${id}/result`)
      .then(setR)
      .catch((e) => setError((e as Error).message));
  }, [id]);

  useEffect(load, [load]);

  const title = r?.exam?.title ?? "ফলাফল";
  const examId = r?.exam?.id;

  return (
    <>
      <PageHead
        icon="trophy"
        title="ফলাফল"
        sub={r?.exam?.title ?? undefined}
        action={
          examId ? (
            <Link href={`/leaderboard/${examId}`} className={btn.outline}>
              <Icon name="trophy" size={18} /> মেধাতালিকা
            </Link>
          ) : undefined
        }
      />
      <Column>
        {error && (
          <>
            <ErrorBox text={error} onRetry={load} />
            <Link href="/account/attempts" className={`${btn.ghost} self-start`}>
              আমার সব পরীক্ষা
            </Link>
          </>
        )}
        {!r && !error && <Skeleton rows={3} />}

        {r && r.result_published === false && (
          <div className="flex flex-col items-center gap-4 rounded-[24px] border border-line bg-surface px-6 py-12 text-center">
            <span className="flex h-20 w-20 items-center justify-center rounded-full bg-amber-soft text-amber">
              <Icon name="clock" size={38} />
            </span>
            <h2 className="text-2xl font-bold">উত্তর জমা হয়েছে</h2>
            <p className="max-w-md text-[15px] leading-relaxed text-muted">
              {r.result_at ? (
                <>
                  ফলাফল প্রকাশ হবে <strong className="text-ink">{fmtDate(r.result_at)}</strong>। তখন এখানে নম্বর, মেধাতালিকায় অবস্থান আর প্রতিটি প্রশ্নের সমাধান দেখতে পাবেন।
                </>
              ) : (
                r.message ?? "ফলাফল প্রকাশের সময় দেখা যাবে।"
              )}
            </p>
            {r.submitted_at && <span className="text-sm text-muted">জমা দিয়েছেন: {fmtDate(r.submitted_at)}</span>}
            <div className="flex flex-wrap justify-center gap-2">
              <Link href="/account/attempts" className={btn.navy}>
                আমার পরীক্ষা ও ফলাফল
              </Link>
              <Link href="/exams" className={btn.ghost}>
                অন্য টেস্ট দিন
              </Link>
            </div>
          </div>
        )}

        {r && r.result_published !== false && (
          <ResultView
            title={title}
            r={r}
            onAgain={r.exam?.mode && r.exam.mode !== "live" && examId ? () => router.push(`/exams/${examId}`) : undefined}
            extra={<Extra r={r} />}
          />
        )}
      </Column>
    </>
  );
}

function Extra({ r }: { r: FullResult }) {
  const pct = r.total_marks ? (r.score / r.total_marks) * 100 : 0;
  const sections = r.by_section ?? [];
  const weak = r.weak_topics ?? [];
  return (
    <>
      <div className={`${card} flex flex-col gap-4`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <strong className="text-lg">{cheer(pct)}</strong>
          <div className="flex flex-wrap gap-1.5">
            {r.passed === true && <Pill tone="ok">পাস</Pill>}
            {r.passed === false && <Pill tone="brand">ফেল</Pill>}
            {r.time_taken_seconds != null && (
              <Pill tone="muted">
                <Icon name="clock" size={13} /> সময় {clock(r.time_taken_seconds)}
              </Pill>
            )}
          </div>
        </div>
        <div className="h-2.5 overflow-hidden rounded-full bg-bg" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label="স্কোর">
          <div className="h-full rounded-full bg-[linear-gradient(90deg,#F2A516,#0F7A3D)]" style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} />
        </div>
        {r.rank != null && r.exam?.id && (
          <Link href={`/leaderboard/${r.exam.id}`} className="flex items-center gap-3 rounded-2xl bg-amber-soft px-4 py-3 text-ink">
            <Icon name="trophy" size={22} className="text-amber" />
            <span className="flex-1 font-semibold">
              মেধাতালিকায় {bn(r.rank)}তম · {bn(r.participants ?? 0)} জনের মধ্যে
            </span>
            <span className="text-sm font-bold text-navy">দেখুন →</span>
          </Link>
        )}
      </div>

      {sections.length > 1 && (
        <section className={`${card} flex flex-col gap-3`} aria-label="বিষয়ভিত্তিক ফলাফল">
          <h3 className="text-lg font-bold">বিষয়ভিত্তিক</h3>
          {sections.map((s) => {
            const ratio = s.questions ? s.correct / s.questions : 0;
            return (
              <div key={s.name} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-3 text-[15px]">
                  <span className="font-semibold">{s.name}</span>
                  <span className="text-sm text-muted">
                    সঠিক {bn(s.correct)} · ভুল {bn(s.wrong)} · মোট {bn(s.questions)}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-bg">
                  <div className={`h-full rounded-full ${ratio >= 0.6 ? "bg-ok" : ratio >= 0.4 ? "bg-amber" : "bg-brand"}`} style={{ width: `${ratio * 100}%` }} />
                </div>
              </div>
            );
          })}
        </section>
      )}

      {weak.length > 0 && (
        <section className="flex flex-col gap-2.5" aria-label="দুর্বল টপিক">
          <h3 className="text-lg font-bold">যেখানে আরও পড়া দরকার</h3>
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
            {weak.map((t) => (
              <Link
                key={t.id}
                href={`/practice?topic_id=${t.id}&title=${encodeURIComponent(t.name)}`}
                className="flex flex-col gap-1 rounded-[18px] border border-line bg-surface p-4 text-ink hover:border-navy"
              >
                <strong className="leading-snug">{t.name}</strong>
                <span className="text-sm text-muted">
                  {bn(t.questions)}টির মধ্যে {bn(t.correct)}টি সঠিক
                </span>
                <span className="mt-1 text-sm font-bold text-navy">অনুশীলন করুন →</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {r.answers_visible === false && <p className="rounded-xl bg-navy-soft px-4 py-3 text-[15px] text-navy">প্রশ্নের সমাধান পরে দেখা যাবে।</p>}
    </>
  );
}
