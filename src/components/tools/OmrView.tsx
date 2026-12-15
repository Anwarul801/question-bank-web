"use client";

import { useCallback, useEffect, useState } from "react";
import { useActiveTrack } from "@/components/track/TrackProvider";
import { btn, ExamSelect, PageBody, PageHead } from "@/components/ui/kit";
import { Icon } from "@/components/ui/Icon";
import { bn } from "@/lib/bn";
import type { Question } from "@/lib/types";
import { ChoiceBox, clock, Confirm, Hero, HeroStat, letter, McqCard, num2, practiceSet, Seg, useToast } from "./shared";

export type OmrFilters = { subject_id?: string; topic_id?: string; sub_topic_id?: string; track_id?: string; title?: string };

const COUNTS = [25, 50, 80, 100];
const NEGATIVES = [0, 0.25, 0.5];
const SECS_PER_Q = 36; // ৩৬ সেকেন্ড/প্রশ্ন, পরীক্ষার মতো

/**
 * Real-exam feel: questions and a bubble sheet. A filled bubble cannot be changed.
 * Score with negative marking at the end, then the right bubbles are shown.
 */
export function OmrView({ filters }: { filters: OmrFilters }) {
  const track = useActiveTrack();
  const toast = useToast();
  const [count, setCount] = useState(50);
  const [negative, setNegative] = useState(0.25);
  const [qs, setQs] = useState<Question[] | null>(null);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [tab, setTab] = useState(0); // 0 প্রশ্নপত্র, 1 OMR শিট (phones)
  const [end, setEnd] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [asking, setAsking] = useState(false);

  const { title, ...rest } = filters;
  const own = Object.values(rest).some(Boolean);

  const start = async () => {
    setLoading(true);
    try {
      const f = own ? rest : { track_id: track.id };
      const list = await practiceSet(f, count);
      if (!list.length) return toast.show("এখানে যথেষ্ট MCQ নেই। অন্য বিষয় বা ট্র্যাক বেছে নিন।", true);
      if (list.length < count) toast.show(`${bn(list.length)}টি প্রশ্ন পাওয়া গেছে, সেগুলো দিয়েই OMR।`);
      setQs(list);
      setAnswers({});
      setDone(false);
      setTab(0);
      setNow(Date.now());
      setEnd(Date.now() + list.length * SECS_PER_Q * 1000);
      window.scrollTo({ top: 0 });
    } catch (e) {
      toast.show((e as Error).message, true);
    } finally {
      setLoading(false);
    }
  };

  const submit = useCallback(() => {
    setAsking(false);
    setDone(true);
    setTab(1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  // Clock: auto-submit when time is up.
  useEffect(() => {
    if (!qs || done || end === null) return;
    const t = setInterval(() => {
      const n = Date.now();
      setNow(n);
      if (n >= end) submit();
    }, 1000);
    return () => clearInterval(t);
  }, [qs, done, end, submit]);

  // Leaving mid-exam loses the sheet.
  useEffect(() => {
    if (!qs || done) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [qs, done]);

  const fill = (q: Question, key: string) => {
    if (done) return;
    if (answers[q.id]) return toast.show("আসল OMR-এর মতো একবার ভরাট করলে আর বদলানো যায় না।");
    setAnswers((a) => ({ ...a, [q.id]: key }));
  };

  if (!qs) {
    return (
      <>
        <PageHead icon="omr" title="OMR প্র্যাকটিস" sub={title ? `${title} · আসল পরীক্ষার মতো বৃত্ত ভরাট` : "আসল পরীক্ষার মতো বৃত্ত ভরাট, শেষে নেগেটিভসহ নম্বর।"} />
        <PageBody>
          <div className="mx-auto flex w-full max-w-[760px] flex-col gap-5">
            <Hero title="আসল পরীক্ষার মতো OMR" icon="omr" sub="প্রশ্ন পড়ে শিটে বৃত্ত ভরাট করুন। একবার ভরাট করলে বদলানো যাবে না, শেষে নেগেটিভসহ নম্বর।" />
            <div className="flex flex-col gap-6 rounded-[20px] border border-line bg-surface p-6">
              {!own && <ExamSelect />}
              <div className="flex flex-col gap-2.5">
                <span className="text-sm font-bold">কয়টি প্রশ্ন</span>
                <div className="grid grid-cols-4 gap-2">
                  {COUNTS.map((n) => (
                    <ChoiceBox key={n} on={count === n} onClick={() => setCount(n)}>
                      {bn(n)}
                    </ChoiceBox>
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-2.5">
                <span className="text-sm font-bold">ভুলে নম্বর কাটা</span>
                <div className="grid grid-cols-3 gap-2">
                  {NEGATIVES.map((n) => (
                    <ChoiceBox key={n} on={negative === n} onClick={() => setNegative(n)}>
                      {n === 0 ? "নেই" : bn(n)}
                    </ChoiceBox>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-center gap-2 rounded-2xl bg-bg py-3 text-[15px] text-muted">
                <Icon name="clock" size={18} /> সময়: <strong className="text-ink">{bn(Math.round((count * SECS_PER_Q) / 60))} মিনিট</strong>
              </div>
              <button type="button" onClick={start} disabled={loading} className={`${btn.primary} h-13 text-[16px]`}>
                {loading ? (
                  <>
                    <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white" /> প্রশ্ন সাজানো হচ্ছে…
                  </>
                ) : (
                  <>
                    <Icon name="play" size={18} /> শুরু করুন
                  </>
                )}
              </button>
            </div>
          </div>
        </PageBody>
        {toast.node}
      </>
    );
  }

  const right = qs.filter((q) => answers[q.id] === q.correct).length;
  const filled = Object.keys(answers).length;
  const wrong = filled - right;
  const score = right - wrong * negative;
  const left = end === null ? 0 : Math.max(0, Math.ceil((end - now) / 1000));

  const sheet = (
    <div className="flex flex-col rounded-[20px] border border-line bg-surface">
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <strong className="text-[15px]">OMR শিট</strong>
        <span className="text-[13px] text-muted">
          ভরাট {bn(filled)}/{bn(qs.length)}
        </span>
      </div>
      <ol className="flex flex-col px-2 py-1 lg:max-h-[calc(100vh-250px)] lg:overflow-auto">
        {qs.map((q, i) => {
          const mine = answers[q.id];
          return (
            <li key={q.id} className="flex items-center gap-2 border-b border-line/60 px-2 py-1.5 last:border-0">
              <span className="w-8 shrink-0 text-[14px] font-bold text-muted tabular-nums">{bn(i + 1)}</span>
              <div className="flex gap-2">
                {q.options.map((o) => {
                  const isMine = mine === o.key;
                  const isRight = o.key === q.correct;
                  const look = !done
                    ? isMine
                      ? "border-ink bg-ink text-surface"
                      : "border-muted/50 text-muted hover:border-navy hover:text-navy"
                    : isMine
                      ? isRight
                        ? "border-ok bg-ok text-white"
                        : "border-brand bg-brand text-white"
                      : isRight
                        ? "border-ok bg-ok-soft text-ok"
                        : "border-muted/40 text-muted";
                  return (
                    <button
                      key={o.key}
                      type="button"
                      aria-label={`প্রশ্ন ${bn(i + 1)}, উত্তর ${letter(o.key)}`}
                      aria-pressed={isMine}
                      onClick={() => fill(q, o.key)}
                      className={`flex h-8.5 w-8.5 items-center justify-center rounded-full border-[1.5px] text-[13px] font-bold transition ${look} ${done || mine ? "cursor-default" : ""}`}
                    >
                      {letter(o.key)}
                    </button>
                  );
                })}
              </div>
              <span className="flex-1" />
              {mine && !done && <Icon name="lock" size={15} className="text-muted" />}
            </li>
          );
        })}
      </ol>
    </div>
  );

  return (
    <div className="container-x pb-28 pt-6">
      <div className="sticky top-[78px] z-20 -mx-1 mb-4 flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface/95 px-4 py-3 shadow-sm backdrop-blur">
        <div className="flex min-w-0 flex-col">
          <strong className="text-[17px]">{done ? "ফলাফল" : `ভরাট ${bn(filled)}/${bn(qs.length)}`}</strong>
          <span className="truncate text-[13px] text-muted">OMR প্র্যাকটিস · নেগেটিভ {negative ? bn(negative) : "নেই"}</span>
        </div>
        {done ? (
          <button type="button" onClick={start} disabled={loading} className={btn.primary}>
            <Icon name="redo" size={17} /> নতুন OMR
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <span className={`rounded-xl px-3 py-2 text-[17px] font-bold tabular-nums ${left < 60 ? "animate-pulse bg-red text-white" : "bg-brand-soft text-brand"}`}>{clock(left)}</span>
            <button type="button" onClick={() => setAsking(true)} className="inline-flex h-11 items-center gap-2 rounded-xl bg-ok px-4 font-semibold text-white">
              জমা দিন
            </button>
          </div>
        )}
      </div>

      {done && (
        <div className="mb-4">
          <Hero>
            <div className="flex gap-2.5">
              <HeroStat value={num2(score)} label="নম্বর" accent />
              <HeroStat value={bn(right)} label="সঠিক" />
              <HeroStat value={bn(wrong)} label="ভুল" />
              <HeroStat value={bn(qs.length - filled)} label="বাদ" />
            </div>
          </Hero>
        </div>
      )}

      <Seg labels={["প্রশ্নপত্র", "OMR শিট"]} value={tab} onChange={setTab} className="mb-4 lg:hidden" />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_380px]">
        <div className={`${tab === 0 ? "flex" : "hidden"} min-w-0 flex-col gap-3 lg:flex`}>
          {qs.map((q, i) => (
            <McqCard key={q.id} q={q} no={i + 1} selected={done ? answers[q.id] : null} reveal={done} showMissed />
          ))}
        </div>
        <div className={`${tab === 1 ? "block" : "hidden"} lg:sticky lg:top-[170px] lg:block lg:self-start`}>{sheet}</div>
      </div>

      <Confirm
        open={asking}
        title="OMR জমা দেবেন?"
        text={`ভরাট করেছেন ${bn(filled)}/${bn(qs.length)}টি বৃত্ত।`}
        yes="জমা দিন"
        onYes={submit}
        onNo={() => setAsking(false)}
      />
      {toast.node}
    </div>
  );
}
