"use client";

import { useNow } from "@/lib/use-now";
import Link from "next/link";
import { useState } from "react";
import { useProgress } from "@/components/study/ProgressProvider";
import { useActiveTrack } from "@/components/track/TrackProvider";
import { btn, ErrorBox, PageBody, PageHead, Skeleton } from "@/components/ui/kit";
import { Icon, tone, type IconName } from "@/components/ui/Icon";
import { bn } from "@/lib/bn";
import { seenIn } from "@/lib/progress";
import type { SubjectRow } from "@/lib/types";
import { Bar, bnDate, Hero, HeroStat, SectionTitle, subjectLink, subjectName, useTrackSubjects } from "./shared";
import { clearPlan, daysLeft, savePlan, useStudyPlan, ymd, type StudyPlan } from "./studyPlan";

const ROUTINE: [IconName, string][] = [
  ["calendar", "প্রতিদিন: নতুন প্রশ্ন + আগের দিনের ভুলগুলো"],
  ["clock", "প্রতি সপ্তাহে: অন্তত একটি মডেল টেস্ট"],
  ["redo", "শেষ ৭ দিন: শুধু রিভিশন, বিগত প্রশ্ন আর ফ্ল্যাশকার্ড"],
];

export function PlannerView() {
  const plan = useStudyPlan();
  const [editing, setEditing] = useState(false);
  const showForm = plan === null || editing;

  return (
    <>
      <PageHead
        icon="calendar"
        title="স্টাডি প্ল্যানার"
        sub="পরীক্ষার তারিখ দিন, প্রতিদিন কতটুকু পড়বেন জেনে নিন।"
        action={
          plan && !editing ? (
            <button type="button" onClick={() => setEditing(true)} className={btn.ghost}>
              <Icon name="pen" size={17} /> বদলান
            </button>
          ) : undefined
        }
      />
      <PageBody>
        <div className="mx-auto flex w-full max-w-[860px] flex-col gap-4">
          {plan === undefined ? (
            <Skeleton rows={2} />
          ) : showForm ? (
            <PlanForm key={plan ? `${plan.exam}|${plan.date}` : "new"} plan={plan} editing={editing} onDone={() => setEditing(false)} />
          ) : (
            <PlanSummary plan={plan} />
          )}
        </div>
      </PageBody>
    </>
  );
}

function PlanForm({ plan, editing, onDone }: { plan: StudyPlan | null; editing: boolean; onDone: () => void }) {
  const [exam, setExam] = useState(plan?.exam ?? "");
  const [date, setDate] = useState(plan?.date ?? "");
  const [err, setErr] = useState<string | null>(null);
  const now = useNow();
  const min = now ? ymd(now) : undefined;
  const max = now ? ymd(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 730)) : undefined;

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!exam.trim() || !date) return setErr("পরীক্ষার নাম আর তারিখ দিন");
    savePlan(exam.trim(), date);
    onDone();
  };

  return (
    <form onSubmit={save} className="flex flex-col gap-5 rounded-[20px] border border-line bg-surface p-6 md:p-7">
      <div className="flex items-start gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-soft text-amber">
          <Icon name="target" size={24} />
        </span>
        <p className="text-[15px] leading-relaxed text-muted">
          যে পরীক্ষার জন্য পড়ছেন তার নাম আর তারিখ দিন। বাকি দিন আর আপনার পড়ার অগ্রগতি দেখে প্রতিদিনের লক্ষ্য বানিয়ে দেব।
        </p>
      </div>
      <label className="flex flex-col gap-2">
        <span className="text-sm font-bold">পরীক্ষার নাম</span>
        <input
          value={exam}
          onChange={(e) => setExam(e.target.value)}
          placeholder="যেমন: বাংলাদেশ ব্যাংক AD (ICT)"
          maxLength={120}
          className="h-12 rounded-xl border border-line bg-bg px-3.5 text-[15px] outline-none focus:border-navy"
        />
      </label>
      <label className="flex flex-col gap-2">
        <span className="text-sm font-bold">পরীক্ষার তারিখ</span>
        <input
          type="date"
          value={date}
          min={min}
          max={max}
          onChange={(e) => setDate(e.target.value)}
          className="h-12 rounded-xl border border-line bg-bg px-3.5 text-[15px] outline-none focus:border-navy"
        />
        {date && <span className="text-[13px] text-muted">{bnDate(date)}</span>}
      </label>
      {err && <ErrorBox text={err} />}
      <div className="flex flex-wrap items-center gap-2">
        <button type="submit" className={`${btn.primary} h-12 flex-1`}>
          প্ল্যান সেভ করুন
        </button>
        {editing && (
          <button type="button" onClick={onDone} className={`${btn.ghost} h-12`}>
            বাতিল
          </button>
        )}
      </div>
      {editing && (
        <button
          type="button"
          onClick={() => {
            clearPlan();
            onDone();
          }}
          className="self-center text-sm font-semibold text-brand"
        >
          প্ল্যান মুছে ফেলুন
        </button>
      )}
    </form>
  );
}

function PlanSummary({ plan }: { plan: StudyPlan }) {
  const track = useActiveTrack();
  const { progress } = useProgress();
  const { subjects, error, retry } = useTrackSubjects(track.id);

  if (error) return <ErrorBox text={error} onRetry={retry} />;
  if (!subjects) return <Skeleton rows={3} />;

  const days = Math.max(daysLeft(plan), 0);
  const count = (s: SubjectRow) => s.questions ?? 0;
  const seen = (s: SubjectRow) => seenIn(progress, `subject:${s.id}`);
  const total = subjects.reduce((a, s) => a + count(s), 0);
  const done = subjects.reduce((a, s) => a + Math.min(seen(s), count(s)), 0);
  const left = Math.max(total - done, 0);
  const perDay = days === 0 ? left : Math.ceil(left / days);
  const ratio = (s: SubjectRow) => (count(s) === 0 ? 1 : seen(s) / count(s));
  // Least-covered subjects first: what to read this week.
  const week = subjects
    .filter((s) => count(s) > 0)
    .sort((a, b) => ratio(a) - ratio(b))
    .slice(0, 4);
  const pct = total === 0 ? 0 : Math.round((done * 100) / total);

  return (
    <>
      <Hero title={plan.exam} sub={`${bnDate(plan.date)} · ${track.name}`} icon="calendar">
        <div className="flex gap-2.5">
          <HeroStat value={bn(days)} label="দিন বাকি" accent />
          <HeroStat value={bn(perDay)} label="প্রশ্ন / দিন" />
          <HeroStat value={`${bn(pct)}%`} label="পড়া হয়েছে" />
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/15">
          <div className="h-full rounded-full bg-[#FFC56B] transition-[width] duration-700" style={{ width: `${total === 0 ? 0 : (done / total) * 100}%` }} />
        </div>
        <span className="text-[13px] text-white/70">
          {bn(done)} / {bn(total)} প্রশ্ন পড়া হয়েছে
        </span>
      </Hero>

      <div className="flex items-start gap-3 rounded-[20px] bg-ok-soft p-4.5 text-ok">
        <Icon name="star" size={22} className="mt-0.5 shrink-0" />
        <p className="text-[15px] font-semibold leading-relaxed">
          {days === 0
            ? "আজ পরীক্ষা! শুধু ভুলগুলো আর বুকমার্ক একবার দেখে নিন। শুভকামনা!"
            : `প্রতিদিন ${bn(perDay)}টি নতুন প্রশ্ন পড়লে পরীক্ষার আগেই পুরো সিলেবাস (${bn(total)} প্রশ্ন) শেষ হবে। শেষ সপ্তাহ রাখুন শুধু রিভিশন আর মডেল টেস্টের জন্য।`}
        </p>
      </div>

      {week.length > 0 && (
        <>
          <SectionTitle>এই সপ্তাহে যা পড়বেন</SectionTitle>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {week.map((s, i) => (
              <Link
                key={s.id}
                href={subjectLink(s)}
                className="group flex flex-col gap-3 rounded-[20px] border border-line bg-surface p-4.5 text-ink transition hover:border-navy hover:text-ink hover:shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[15px] font-bold ${tone(i)}`}>{bn(i + 1)}</span>
                  <strong className="min-w-0 flex-1 truncate text-[16px]">{subjectName(s)}</strong>
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-red text-white transition group-hover:scale-105">
                    <Icon name="play" size={15} />
                  </span>
                </div>
                <Bar value={ratio(s)} tone="bg-navy" />
                <span className="text-[13px] text-muted">
                  {bn(Math.min(seen(s), count(s)))}/{bn(count(s))} প্রশ্ন পড়া হয়েছে
                </span>
              </Link>
            ))}
          </div>
        </>
      )}

      <SectionTitle>রুটিন</SectionTitle>
      <div className="flex flex-col gap-2.5">
        {ROUTINE.map(([icon, text], i) => (
          <div key={text} className="flex items-center gap-3.5 rounded-[18px] border border-line bg-surface p-4">
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tone(i + 3)}`}>
              <Icon name={icon} size={20} />
            </span>
            <span className="text-[15px]">{text}</span>
          </div>
        ))}
      </div>
    </>
  );
}
