"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Avatar, clock, Column, num2 } from "@/components/account/shared";
import type { LeaderboardFull } from "@/components/account/types";
import { useAuth } from "@/components/auth/AuthProvider";
import { fmtDate } from "@/components/exam/ExamCardView";
import { Icon } from "@/components/ui/Icon";
import { btn, Empty, ErrorBox, PageHead, Skeleton } from "@/components/ui/kit";
import { bn } from "@/lib/bn";
import { api } from "@/lib/client";
import type { ExamDetail } from "@/lib/types";

const MEDAL = ["", "bg-[#F2A516]", "bg-[#9AA9BD]", "bg-[#CD7F32]"];

export function LeaderboardView({ id }: { id: string }) {
  const { user, ready } = useAuth();
  const [d, setD] = useState<LeaderboardFull | null>(null);
  const [exam, setExam] = useState<ExamDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    api<LeaderboardFull>(`exams/${id}/leaderboard`)
      .then(setD)
      .catch((e) => setError((e as Error).message));
    api<ExamDetail>(`exams/${id}`)
      .then(setExam)
      .catch(() => setExam(null));
  }, [id]);

  // wait for the saved token, so "is_me" / "me" come back for a signed-in learner
  useEffect(() => {
    if (ready) load();
  }, [ready, load, user?.id]);

  const top = d?.top ?? [];
  const podium = top.slice(0, 3);

  return (
    <>
      <PageHead icon="trophy" title="মেধাতালিকা" sub={exam?.title} action={<Link href={`/exams/${id}`} className={btn.ghost}>পরীক্ষার পাতা</Link>} />
      <Column>
        {error && <ErrorBox text={error} onRetry={load} />}
        {!d && !error && <Skeleton rows={3} />}

        {d && !d.published && (
          <Empty title="মেধাতালিকা এখনো প্রকাশ হয়নি" sub={d.result_at ? `প্রকাশ হবে ${fmtDate(d.result_at)}।` : "ফলাফল প্রকাশের পর এখানে দেখা যাবে।"} action={<Link href="/exams" className={btn.navy}>অন্য টেস্ট দেখুন</Link>} />
        )}

        {d?.published && (
          <>
            <div className="grid grid-cols-3 gap-3 rounded-[24px] bg-deep p-5 text-center text-white md:p-6">
              {(
                [
                  [d.me ? bn(d.me.rank) : "—", "আপনার অবস্থান"],
                  [bn(d.participants ?? 0), "অংশগ্রহণকারী"],
                  [d.me ? num2(d.me.score) : "—", "আপনার নম্বর"],
                ] as const
              ).map(([v, l]) => (
                <div key={l} className="flex flex-col">
                  <strong className="font-display text-3xl md:text-4xl">{v}</strong>
                  <span className="text-xs text-[#C9D8EA] md:text-sm">{l}</span>
                </div>
              ))}
            </div>
            {!user && (
              <p className="rounded-xl bg-navy-soft px-4 py-3 text-[15px] text-navy">
                নিজের অবস্থান দেখতে <Link href={`/login?next=/leaderboard/${id}`} className="font-bold">লগইন করুন</Link>।
              </p>
            )}

            {podium.length > 0 && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {podium.map((t) => (
                  <div key={t.rank} className={`flex flex-col items-center gap-2 rounded-[20px] border p-5 text-center ${t.is_me ? "border-navy bg-navy-soft" : "border-line bg-surface"}`}>
                    <div className="relative">
                      <Avatar src={t.avatar} name={t.name} size={64} />
                      <span className={`absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white ${MEDAL[t.rank]}`}>{bn(t.rank)}</span>
                    </div>
                    <strong className="line-clamp-1">{t.name}{t.is_me ? " (আপনি)" : ""}</strong>
                    <span className="font-display text-2xl font-bold text-navy">{num2(t.score)}</span>
                    <span className="text-xs text-muted">সঠিক {bn(t.correct)} · ভুল {bn(t.wrong)} · {clock(t.time_taken_seconds)}</span>
                  </div>
                ))}
              </div>
            )}

            {top.length > 3 && (
              <ol className="flex flex-col overflow-hidden rounded-[20px] border border-line bg-surface">
                {top.slice(3).map((t) => (
                  <li key={t.rank} className={`flex items-center gap-3 border-b border-line px-4 py-3 last:border-0 ${t.is_me ? "bg-navy-soft" : ""}`}>
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-bg text-sm font-bold">{bn(t.rank)}</span>
                    <Avatar src={t.avatar} name={t.name} size={40} />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <strong className="truncate">{t.name}{t.is_me ? " (আপনি)" : ""}</strong>
                      <span className="text-xs text-muted">সঠিক {bn(t.correct)} · ভুল {bn(t.wrong)} · {clock(t.time_taken_seconds)}</span>
                    </span>
                    <strong className="font-display text-lg text-navy">{num2(t.score)}</strong>
                  </li>
                ))}
              </ol>
            )}
            {top.length === 0 && <Empty title="এখনো কেউ অংশ নেয়নি" />}
            {d.me && d.me.rank > top.length && (
              <div className="flex items-center gap-3 rounded-[20px] border border-navy bg-navy-soft px-4 py-3">
                <Icon name="user" size={20} className="text-navy" />
                <span className="flex-1 font-semibold">আপনার অবস্থান {bn(d.me.rank)}তম</span>
                <strong className="font-display text-lg text-navy">{num2(d.me.score)}</strong>
              </div>
            )}
          </>
        )}
      </Column>
    </>
  );
}
