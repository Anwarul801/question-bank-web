"use client";

import Link from "next/link";
import { RequireLogin } from "@/components/auth/RequireLogin";
import { useProgress } from "@/components/study/ProgressProvider";
import { useActiveTrack } from "@/components/track/TrackProvider";
import { ErrorBox, ExamSelect, PageBody, PageHead, Skeleton } from "@/components/ui/kit";
import { Icon, tone } from "@/components/ui/Icon";
import { bn } from "@/lib/bn";
import { accuracy, answeredCount, mistakes } from "@/lib/progress";
import type { SubjectRow } from "@/lib/types";
import { Bar, Hero, HeroStat, RowLink, SectionTitle, subjectLink, subjectName, useTrackSubjects } from "./shared";

const MIN = 5;

export function WeakTopicsView() {
  return (
    <>
      <PageHead icon="chart" title="দুর্বল বিষয়" sub="কোন বিষয়ে ভুল বেশি, কোনটা আগে পড়বেন।" />
      <RequireLogin title="দুর্বল বিষয় দেখতে লগইন করুন" sub="লগইন করলে আপনার উত্তরগুলো থেকে বিষয়ভিত্তিক নির্ভুলতা হিসাব করে দেখাব।">
        <PageBody>
          <div className="mx-auto flex w-full max-w-[900px] flex-col gap-4">
            <Weak />
          </div>
        </PageBody>
      </RequireLogin>
    </>
  );
}

function Weak() {
  const track = useActiveTrack();
  const { progress } = useProgress();
  const { subjects, error, retry } = useTrackSubjects(track.id);

  const hero = (
    <Hero>
      <div className="flex gap-2.5">
        <HeroStat value={bn(answeredCount(progress))} label="উত্তর দিয়েছেন" />
        <HeroStat value={`${bn(Math.round(accuracy(progress) * 100))}%`} label="মোট নির্ভুল" accent />
        <HeroStat value={bn(mistakes(progress).length)} label="ভুল" />
      </div>
    </Hero>
  );

  if (error)
    return (
      <>
        {hero}
        <ErrorBox text={error} onRetry={retry} />
      </>
    );
  if (!subjects)
    return (
      <>
        {hero}
        <Skeleton rows={3} />
      </>
    );

  const rows = subjects.map((s) => {
    let answered = 0;
    let correct = 0;
    for (const id of progress.topics[`subject:${s.id}`] ?? []) {
      const a = progress.answers[id];
      if (a === undefined) continue;
      answered++;
      if (a) correct++;
    }
    return { s, answered, correct };
  });
  const enough = rows.filter((r) => r.answered >= MIN).sort((a, b) => a.correct / a.answered - b.correct / b.answered);
  const few = rows.filter((r) => r.answered < MIN);

  return (
    <>
      {hero}
      <div className="rounded-[20px] border border-line bg-surface p-4.5">
        <ExamSelect />
      </div>
      {enough.length === 0 ? (
        <div className="flex items-start gap-3 rounded-[20px] bg-amber-soft p-4.5 text-amber">
          <Icon name="alert" size={22} className="mt-0.5 shrink-0" />
          <p className="text-[15px] font-semibold leading-relaxed">কোনো বিষয়ে অন্তত ৫টি MCQ-র উত্তর দিলে এখানে বিষয়ভিত্তিক নির্ভুলতা দেখা যাবে।</p>
        </div>
      ) : (
        <>
          <SectionTitle>আগে এগুলো পড়ুন</SectionTitle>
          <div className="flex flex-col gap-3">
            {enough.map((r, i) => (
              <WeakRow key={r.s.id} s={r.s} answered={r.answered} correct={r.correct} i={i} />
            ))}
          </div>
        </>
      )}
      {few.length > 0 && (
        <>
          <SectionTitle>এখনও যথেষ্ট উত্তর দেননি</SectionTitle>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {few.map((r) => (
              <RowLink
                key={r.s.id}
                href={subjectLink(r.s)}
                icon="book"
                toneClass="bg-bg text-muted"
                title={subjectName(r.s)}
                sub={`${bn(r.answered)}টি উত্তর · অন্তত ${bn(MIN)}টি দরকার`}
              />
            ))}
          </div>
        </>
      )}
    </>
  );
}

function WeakRow({ s, answered, correct, i }: { s: SubjectRow; answered: number; correct: number; i: number }) {
  const acc = correct / answered;
  const look = acc < 0.5 ? { text: "text-brand", bg: "bg-brand-soft", bar: "bg-brand", label: "দুর্বল" } : acc < 0.75 ? { text: "text-amber", bg: "bg-amber-soft", bar: "bg-amber", label: "মাঝারি" } : { text: "text-ok", bg: "bg-ok-soft", bar: "bg-ok", label: "ভালো" };
  return (
    <Link href={subjectLink(s)} className="group flex flex-col gap-3 rounded-[20px] border border-line bg-surface p-5 text-ink transition hover:border-navy hover:text-ink hover:shadow-sm">
      <div className="flex items-center gap-3">
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tone(i)}`}>
          <Icon name="book" size={20} />
        </span>
        <strong className="min-w-0 flex-1 truncate text-[16px]">{subjectName(s)}</strong>
        <span className={`rounded-full px-2.5 py-0.5 text-[12.5px] font-bold ${look.bg} ${look.text}`}>{look.label}</span>
        <span className={`w-14 text-right text-lg font-bold tabular-nums ${look.text}`}>{bn(Math.round(acc * 100))}%</span>
      </div>
      <Bar value={acc} tone={look.bar} />
      <span className="text-[13px] text-muted">
        {bn(answered)}টি উত্তরে {bn(correct)}টি সঠিক
      </span>
    </Link>
  );
}
