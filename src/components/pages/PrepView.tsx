"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { CutOffBox } from "@/components/exam/CutOff";
import { gradeLocally, TestRunner } from "@/components/exam/TestRunner";
import { SectionBar } from "@/components/study/syllabus";
import { bnDate, practiceSet } from "@/components/tools/shared";
import { savePlan, ymd } from "@/components/tools/studyPlan";
import { useActiveTrack } from "@/components/track/TrackProvider";
import { Icon } from "@/components/ui/Icon";
import { btn, Empty, ErrorBox, PageBody, PageHead, Skeleton } from "@/components/ui/kit";
import { bn } from "@/lib/bn";
import { api, ApiError } from "@/lib/client";
import { buildPlan, dayOf, daysBetween, loadPrep, savePrep, type PlanBlock, type SavedPrep } from "@/lib/prep-plan";
import type { PastExamCard, Prep, PrepTopic, Question } from "@/lib/types";
import { useNow } from "@/lib/use-now";

const COUNTS = [10, 25, 50, 100];
const SECS = 36; // a question, as in the other tests
const topicHref = (t: PrepTopic, type: "mcq" | "written") => `/questions?subject_id=${t.subject_id}&topic_id=${t.id}&type=${type}`;
const testHref = (t: PrepTopic) => `/practice?subject_id=${t.subject_id}&topic_id=${t.id}&count=20&start=1&title=${encodeURIComponent(`টেস্ট: ${t.name}`)}`;

/** One exam's preparation: days left, a day-by-day plan from what its past papers asked, tests and papers. */
export function PrepView({ circular, track, post }: { circular: string | null; track: string | null; post: string | null }) {
  const active = useActiveTrack();
  const trackId = track ?? (active.id ? String(active.id) : null);
  // Kept with what it was asked for: after another track is picked the old track's plan is not shown while the new one loads.
  const want = `${circular ?? ""}|${trackId ?? ""}|${post ?? ""}`;
  const [got, setGot] = useState<{ want: string; d: Prep } | null>(null);
  const d = got && got.want === want ? got.d : null;
  const [error, setError] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const [run, setRun] = useState(0);
  const [test, setTest] = useState<{ no: number; questions: Question[] } | null>(null);

  useEffect(() => {
    if (!circular && !trackId) return;
    let live = true;
    setError(null);
    setMissing(false); // another track / post: an earlier "not found" no longer applies
    api<Prep>("prep", { query: circular ? { circular } : { track_id: trackId, post } })
      .then((x) => live && setGot({ want, d: x }))
      .catch((e: Error) => live && (e instanceof ApiError && e.status === 404 ? setMissing(true) : setError(e.message)));
    return () => {
      live = false;
    };
  }, [circular, trackId, post, run, want]);

  if (test && d)
    return (
      <div className="container-x pb-18 pt-7">
        <TestRunner
          key={test.no}
          title={`${d.post?.name ?? d.name}: মডেল টেস্ট`}
          questions={test.questions}
          seconds={test.questions.length * SECS}
          onSubmit={async (a) => gradeLocally(test.questions, a, 0.25)}
          onAgain={() => setTest(null)}
          againLabel="প্রস্তুতির পাতায় ফিরুন"
        />
      </div>
    );

  return (
    <>
      <PageHead
        icon="target"
        title={d?.name ?? "পরীক্ষার প্রস্তুতি"}
        sub={
          d
            ? d.papers > 0
              ? `${d.post && d.post.name !== d.name ? `${d.post.name}: ` : ""}বিগত ${bn(d.papers)}টি প্রশ্নপত্রের ${bn(d.questions)}টি প্রশ্ন দেখে সাজানো।`
              : d.track.name
            : undefined
        }
        action={
          d?.circular ? (
            <Link href={`/circulars/${d.circular.slug}`} className={btn.ghost}>
              সার্কুলার দেখুন
            </Link>
          ) : (
            <Link href="/syllabus" className={btn.ghost}>
              অন্য পদ
            </Link>
          )
        }
      />
      <PageBody>
        {error && <ErrorBox text={error} onRetry={() => setRun(run + 1)} />}
        {!d && !error && !missing && <Skeleton rows={4} />}
        {missing && (
          <Empty
            title="এই পরীক্ষাটি পাওয়া গেল না"
            sub="লিংকটি পুরোনো হতে পারে। তালিকা থেকে আপনার পদ বেছে নিন।"
            action={
              <Link href="/syllabus" className={btn.navy}>
                পদ বাছাই করুন
              </Link>
            }
          />
        )}
        {d && d.papers === 0 && (
          <Empty
            title="এই পরীক্ষার বিগত প্রশ্নপত্র এখনো যোগ হয়নি"
            sub="প্রশ্নপত্র যোগ হলে এখানে রুটিন তৈরি হবে। ততদিন বিষয় ধরে পড়তে পারেন।"
            action={
              <Link href="/syllabus" className={btn.navy}>
                সিলেবাস দেখুন
              </Link>
            }
          />
        )}
        {d && d.papers > 0 && (
          <div className="grid items-start gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_320px]">
            <Plan d={d} store={circular ? `c:${circular}` : `t:${d.track.id}:${post ?? ""}`} />
            <div className="flex flex-col gap-10">
              <Tests d={d} onStart={(questions) => setTest((t) => ({ no: (t?.no ?? 0) + 1, questions }))} />
              <section aria-label="কোন অংশ থেকে কত" className="flex flex-col gap-3">
                <h2 className="text-xl font-bold">কোন অংশ থেকে কত</h2>
                <SectionBar sections={d.sections} />
              </section>
              <Papers list={d.recent_papers} />
            </div>
          </div>
        )}
      </PageBody>
    </>
  );
}

function Plan({ d, store }: { d: Prep; store: string }) {
  const now = useNow();
  const today = now ? ymd(now) : null;
  const [saved, setSaved] = useState<SavedPrep | null>(null);
  const [edit, setEdit] = useState(false);
  const [date, setDate] = useState("");
  const official = d.exam_at ? ymd(new Date(d.exam_at)) : "";

  useEffect(() => {
    const s = loadPrep(store);
    setSaved(s);
    setDate(s?.date ?? official);
  }, [store, official]);

  const keep = useCallback(
    (s: SavedPrep) => {
      setSaved(s);
      savePrep(store, s);
    },
    [store],
  );
  const make = (done: number[]) => {
    if (!today || !date || date <= today) return;
    keep({ date, start: today, done, skip: done });
    savePlan(d.name, date); // the countdown on the dashboard
    setEdit(false);
  };

  const plan = useMemo(() => {
    if (!saved) return null;
    const skip = new Set(saved.skip ?? []);
    return buildPlan(d.topics.filter((t) => !skip.has(t.id)), daysBetween(saved.start, saved.date));
  }, [saved, d.topics]);

  if (!today) return <Skeleton rows={3} />;

  const over = !!saved && saved.date <= today;
  if (!saved || edit || over)
    return (
      <section aria-label="রুটিন বানান" className="flex flex-col gap-6">
        <div className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-5 md:p-6">
          <h2 className="text-2xl font-bold">পরীক্ষা কবে?</h2>
          <p className="max-w-[56ch] text-muted">
            {over ? "আগের তারিখ পার হয়ে গেছে। নতুন তারিখ দিন।" : "তারিখ দিলে আজ থেকে পরীক্ষার আগের দিন পর্যন্ত রুটিন হবে। যে টপিক বেশি এসেছে সেটা আগে, শেষ কয়দিন রিভিশন।"}
          </p>
          <div className="flex flex-wrap items-end gap-3">
            <label className="flex flex-col gap-1.5 text-sm font-semibold">
              পরীক্ষার তারিখ
              <input type="date" value={date} min={dayOf(today, 2)} onChange={(e) => setDate(e.target.value)} className="h-12 rounded-lg border border-line bg-surface px-3 text-base font-normal" />
            </label>
            <button type="button" disabled={!date || date <= today} onClick={() => make(saved?.done ?? [])} className={`${btn.primary} h-12`}>
              রুটিন বানান
            </button>
            {edit && !over && (
              <button type="button" onClick={() => setEdit(false)} className={`${btn.ghost} h-12`}>
                বাদ দিন
              </button>
            )}
          </div>
          {!!official && date === official && <p className="text-sm text-muted">তারিখটি সার্কুলার থেকে নেওয়া। প্রবেশপত্রের সাথে মিলিয়ে নিন।</p>}
        </div>
        <TopTopics list={d.topics} />
      </section>
    );

  const day = daysBetween(saved.start, today) + 1;
  const done = new Set(saved.done);
  const blocks = plan!.blocks;
  const mine = blocks.flatMap((b) => b.topics);
  const finished = mine.filter((t) => done.has(t.id)).length;
  const late = blocks.filter((b) => b.to < day).flatMap((b) => b.topics).filter((t) => !done.has(t.id));
  const now_ = blocks.find((b) => b.from <= day && day <= b.to);
  const toggle = (id: number) => keep({ ...saved, done: done.has(id) ? saved.done.filter((x) => x !== id) : [...saved.done, id] });
  const left = daysBetween(today, saved.date);

  return (
    <section aria-label="পড়ার রুটিন" className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3 border-b-2 border-print pb-4">
        <p className="flex items-end gap-3">
          <strong className="font-display text-6xl leading-[.85] text-print">{bn(left)}</strong>
          <span className="leading-tight">
            <strong className="block">দিন বাকি</strong>
            <span className="text-muted">{bnDate(saved.date)}</span>
          </span>
        </p>
        <div className="flex min-w-[180px] flex-col gap-1.5">
          <span className="text-sm text-muted">
            {bn(mine.length)}টির মধ্যে {bn(finished)}টি টপিক শেষ
          </span>
          <span className="block h-2 bg-print-line/50">
            <span className="block h-full bg-pen transition-[width]" style={{ width: `${mine.length ? (finished * 100) / mine.length : 0}%` }} />
          </span>
        </div>
      </div>

      {late.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-amber-soft px-4 py-3 text-amber">
          <span className="min-w-0 flex-[1_1_240px] font-semibold">আগের দিনের {bn(late.length)}টি টপিক বাকি আছে।</span>
          <button type="button" onClick={() => make(saved.done)} className={btn.ghost}>
            আজ থেকে নতুন করে সাজান
          </button>
        </div>
      )}

      {now_ && (
        <div className="flex flex-col gap-3 rounded-xl border-2 border-pen bg-surface p-5">
          <h2 className="text-2xl font-bold">আজকের পড়া</h2>
          {now_.topics.length ? (
            <ul className="flex flex-col gap-4">
              {now_.topics.map((t) => (
                <li key={t.id} className="flex flex-col gap-2.5">
                  <Tick t={t} on={done.has(t.id)} onToggle={() => toggle(t.id)} />
                  <div className="flex flex-wrap gap-2 pl-9">
                    <Link href={topicHref(t, "mcq")} className={btn.navy}>MCQ পড়ুন</Link>
                    {t.written > 0 && <Link href={topicHref(t, "written")} className={btn.ghost}>লিখিত পড়ুন</Link>}
                    <Link href={testHref(t)} className={btn.ghost}>টেস্ট দিন</Link>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <Revision />
          )}
        </div>
      )}

      <div className="flex flex-col">
        <h2 className="mb-2 text-xl font-bold">পুরো রুটিন</h2>
        <ol className="flex flex-col">
          {blocks.map((b) => (
            <Row key={b.from} b={b} start={saved.start} day={day} done={done} onToggle={toggle} />
          ))}
        </ol>
        {plan!.dropped > 0 && <p className="mt-3 text-sm text-muted">সময় কম বলে সবচেয়ে কম আসা {bn(plan!.dropped)}টি টপিক বাদ রাখা হয়েছে।</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setEdit(true)} className={btn.ghost}>
          তারিখ বদলান
        </button>
      </div>
      <p className="text-sm text-muted">রুটিনটি শুধু এই ব্রাউজারে রাখা আছে।</p>
    </section>
  );
}

function Tick({ t, on, onToggle }: { t: PrepTopic; on: boolean; onToggle: () => void }) {
  return (
    <label className="flex min-h-10 cursor-pointer items-start gap-3">
      <input type="checkbox" checked={on} onChange={onToggle} className="mt-1 h-6 w-6 shrink-0 accent-[var(--pen)]" />
      <span className="min-w-0">
        <span className={`block font-semibold leading-snug ${on ? "text-muted line-through" : ""}`}>{t.name}</span>
        <span className="text-sm text-muted">
          {t.subject}, এসেছে {bn(t.count)} বার
        </span>
      </span>
    </label>
  );
}

function Row({ b, start, day, done, onToggle }: { b: PlanBlock; start: string; day: number; done: Set<number>; onToggle: (id: number) => void }) {
  const here = b.from <= day && day <= b.to;
  const short = (n: number) => bnDate(dayOf(start, n)).split(" ").slice(0, 2).join(" ");
  return (
    <li className={`grid grid-cols-[92px_minmax(0,1fr)] gap-3 border-b border-line py-3 sm:grid-cols-[130px_minmax(0,1fr)] ${b.to < day ? "opacity-60" : ""}`}>
      <span className="text-sm leading-snug">
        <strong className={`block ${here ? "text-pen" : ""}`}>{here ? "আজ" : short(b.from)}</strong>
        {b.to > b.from && <span className="text-muted">{here ? `${short(b.to)} পর্যন্ত` : `থেকে ${short(b.to)}`}</span>}
      </span>
      {b.topics.length ? (
        <span className="flex flex-col gap-2">
          {b.topics.map((t) => (
            <Tick key={t.id} t={t} on={done.has(t.id)} onToggle={() => onToggle(t.id)} />
          ))}
        </span>
      ) : (
        <strong>রিভিশন আর মডেল টেস্ট</strong>
      )}
    </li>
  );
}

function Revision() {
  return (
    <div className="flex flex-col gap-3">
      <p>নতুন কিছু নয়। ভুল করা প্রশ্নগুলো আবার দেখুন, দিনে একটা মডেল টেস্ট দিন।</p>
      <div className="flex flex-wrap gap-2">
        <Link href="/mistakes" className={btn.navy}>আমার ভুল</Link>
        <Link href="/review" className={btn.ghost}>রিভিশন</Link>
      </div>
    </div>
  );
}

/** Before a date is set: what comes most, as bars. */
function TopTopics({ list }: { list: PrepTopic[] }) {
  const max = list[0]?.count ?? 1;
  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-xl font-bold">সবচেয়ে বেশি আসা টপিক</h2>
      <ol className="flex flex-col">
        {list.slice(0, 12).map((t) => (
          <li key={t.id}>
            <Link href={topicHref(t, "mcq")} className="grid grid-cols-[minmax(0,1fr)_minmax(60px,30%)_auto] items-center gap-3 border-b border-line py-2.5 text-ink hover:text-navy">
              <span className="min-w-0 leading-snug">
                <strong className="block">{t.name}</strong>
                <span className="text-sm text-muted">{t.subject}</span>
              </span>
              <span className="block h-2.5 bg-navy-soft">
                <span className="block h-full bg-navy" style={{ width: `${Math.max(4, (t.count * 100) / max)}%` }} />
              </span>
              <span className="w-14 text-right text-sm tabular-nums">{bn(t.count)} বার</span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Tests({ d, onStart }: { d: Prep; onStart: (q: Question[]) => void }) {
  const mcq = d.topics.reduce((a, t) => a + t.mcq, 0);
  const [count, setCount] = useState(25);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!mcq) return null;
  const start = async () => {
    setBusy(true);
    setError(null);
    try {
      const qs = await practiceSet({ track_id: d.track.id, post: d.post?.key }, count);
      if (qs.length) onStart(qs);
      else setError("এই মুহূর্তে প্রশ্ন পাওয়া গেল না।");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <section aria-label="মডেল টেস্ট" className="flex flex-col gap-3 rounded-md border border-print-line bg-paper p-5">
      <h2 className="text-xl font-bold text-print">মডেল টেস্ট</h2>
      <p className="text-[15px] text-muted">{d.post ? "এই পদের বিগত পরীক্ষার MCQ থেকে, প্রতিবার নতুন করে বাছা।" : "এই পরীক্ষার প্রশ্নব্যাংক থেকে, প্রতিবার নতুন করে বাছা।"} ভুলে ০.২৫ কাটা।</p>
      <div role="group" aria-label="কয়টি প্রশ্ন" className="flex gap-2">
        {COUNTS.map((n) => (
          <button key={n} type="button" aria-pressed={count === n} aria-label={`${bn(n)}টি প্রশ্ন`} onClick={() => setCount(n)} className={`h-12 w-12 rounded-full border-[1.5px] font-semibold ${count === n ? "border-pen bg-pen text-surface" : "border-print text-print"}`}>
            {bn(n)}
          </button>
        ))}
      </div>
      <button type="button" onClick={start} disabled={busy} className={btn.primary}>
        {busy ? "প্রশ্ন সাজানো হচ্ছে…" : `${bn(Math.round((count * SECS) / 60))} মিনিটের টেস্ট শুরু`}
      </button>
      {error && <p role="alert" className="text-sm font-semibold text-brand">{error}</p>}
    </section>
  );
}

function Papers({ list }: { list: PastExamCard[] }) {
  if (!list.length) return null;
  const cut = list.find((p) => p.cut_off?.mark != null);
  return (
    <section aria-label="বিগত প্রশ্নপত্র" className="flex flex-col gap-3">
      <h2 className="text-xl font-bold">বিগত প্রশ্নপত্র</h2>
      {cut && (
        <>
          <p className="text-sm text-muted">{cut.label || cut.title}</p>
          <CutOffBox cut={cut.cut_off} total={cut.total_marks} />
        </>
      )}
      <ul className="flex flex-col">
        {list.map((p) => (
          <li key={p.id} className="border-b border-line">
            <Link href={`/past-exams/${p.slug || p.id}`} className="flex items-start justify-between gap-3 py-3 text-ink hover:text-navy">
              <span className="min-w-0">
                <span className="block font-semibold leading-snug">{p.title}</span>
                <span className="text-sm text-muted">
                  {[p.year ? bn(p.year) : null, `${bn(p.questions_count ?? 0)}টি প্রশ্ন`, p.cut_off?.mark != null ? `কাট-অফ ${bn(p.cut_off.mark)}` : null].filter(Boolean).join(", ")}
                </span>
              </span>
              <Icon name="chevRight" size={18} className="mt-1 shrink-0 text-muted" />
            </Link>
          </li>
        ))}
      </ul>
      <Link href={"/past-exams"} className="self-start font-semibold text-navy underline underline-offset-4">
        সব প্রশ্নপত্র
      </Link>
    </section>
  );
}
