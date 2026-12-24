"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { CutOffBox } from "@/components/exam/CutOff";
import { ResultCardButton } from "@/components/exam/ResultCard";
import { AnswerSheet, Mark } from "@/components/omr/Sheet";
import { btn, ErrorBox, PageBody, PageHead, Skeleton } from "@/components/ui/kit";
import { Icon } from "@/components/ui/Icon";
import { bn } from "@/lib/bn";
import { api } from "@/lib/client";
import type { PastExamDetail, Question } from "@/lib/types";
import { ChoiceBox, letter, McqCard, num2, TelegramCard, useTelegramUrl } from "./shared";

/** The question's number on the printed paper (written questions skipped in the list don't shift it). */
const paperNo = (q: Question, i: number) => (Number.isFinite(Number(q.number)) && q.number ? Number(q.number) : i + 1);

const NEGATIVES = [0, 0.25, 0.5];
const TABS = ["সমাধান", "আমার নম্বর", "আলোচনা"];
const KEY = (id: string) => `abc.hall_${id}`;

type Hall = { mine: Record<number, string>; negative: number; per: number | null };

function loadHall(id: string): Hall {
  try {
    const v = JSON.parse(localStorage.getItem(KEY(id)) ?? "null");
    if (v && typeof v.mine === "object" && v.mine) return { mine: v.mine, negative: NEGATIVES.includes(v.negative) ? v.negative : 0.25, per: typeof v.per === "number" && v.per > 0 ? v.per : null };
  } catch {
    /* nothing kept */
  }
  return { mine: {}, negative: 0.25, per: null };
}

/**
 * After a real exam: its paper with every answer and explanation. The learner marks what they marked in the
 * hall (kept in this browser), gets the likely score with negative marking, and sees it against the cut-off.
 */
export function DiscussionView({ id }: { id: string }) {
  const [e, setE] = useState<PastExamDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const [hall, setHall] = useState<Hall>({ mine: {}, negative: 0.25, per: null });
  const [tab, setTab] = useState(0);
  const [sheetOnly, setSheetOnly] = useState(false);
  const telegram = useTelegramUrl();

  useEffect(() => {
    let live = true;
    api<PastExamDetail>(`past-exams/${id}`)
      .then((d) => {
        if (!live) return;
        setE(d);
        setHall(loadHall(String(d.id)));
      })
      .catch((x: Error) => live && setError(x.message));
    return () => {
      live = false;
    };
  }, [id, tick]);

  const qs = useMemo(() => (e?.questions ?? []).filter((q) => q.options?.length), [e]);

  if (error)
    return (
      <div className="container-x max-w-[900px] py-10">
        <ErrorBox
          text={error}
          onRetry={() => {
            setError(null);
            setTick((t) => t + 1);
          }}
        />
      </div>
    );
  if (!e)
    return (
      <div className="container-x max-w-[900px] py-10">
        <Skeleton rows={4} />
      </div>
    );

  const keep = (next: Partial<Hall>) => {
    const v = { ...hall, ...next };
    setHall(v);
    try {
      localStorage.setItem(KEY(String(e.id)), JSON.stringify(v));
    } catch {
      /* storage blocked: kept until the page is closed */
    }
  };
  const mark = (q: number, k: string) => {
    const mine = { ...hall.mine };
    if (mine[q] === k) delete mine[q];
    else mine[q] = k;
    keep({ mine });
  };

  const { mine, negative } = hall;
  // A cancelled question gives and takes no marks here
  const counted = qs.filter((q) => !q.is_cancelled && q.correct);
  const cancelled = qs.length - counted.length;
  const onlyMcq = (e.questions ?? []).length === qs.length;
  // 100 marks / 80 questions = 1.25. Anything odd (questions missing from our copy) means 1.
  const each = onlyMcq && e.total_marks && qs.length ? e.total_marks / qs.length : 1;
  const guess = each * 4 === Math.round(each * 4) ? each : 1;
  const per = hall.per ?? guess;
  const right = counted.filter((q) => mine[q.id] === q.correct).length;
  const marked = counted.filter((q) => mine[q.id]).length;
  const wrong = marked - right;
  const score = Math.round((right * per - wrong * negative) * 100) / 100;
  const total = Math.round(counted.length * per * 100) / 100;

  const sheet = (reveal: boolean, className: string, columns = "") => (
    <AnswerSheet
      className={className}
      columns={columns}
      note={`${bn(marked)} / ${bn(counted.length)}`}
      labels={["a", "b", "c", "d", "e"].map(letter)}
      marked={reveal}
      rows={qs.map((q, i) => ({ id: q.id, no: paperNo(q, i), options: q.options.map((o) => o.key), picked: mine[q.id], correct: q.correct }))}
      onPick={reveal ? undefined : (r, k) => mark(r.id, k)}
      onRow={(i) => document.getElementById(`q-${qs[i].id}`)?.scrollIntoView({ block: "center" })}
    />
  );

  const cards = (reveal: boolean) =>
    qs.map((q, i) => (
      <div key={`${reveal}-${q.id}`} id={`q-${q.id}`} className="scroll-mt-32">
        <McqCard q={q} no={paperNo(q, i)} selected={mine[q.id]} reveal={reveal} showMissed={marked > 0} onPick={reveal ? undefined : (k) => mark(q.id, k)} />
      </div>
    ));

  return (
    <>
      <PageHead
        icon="chat"
        title={e.title}
        sub={`${[e.institution?.name, e.year ? bn(e.year) : null].filter(Boolean).join(", ")}। সব উত্তর, আর আপনার সম্ভাব্য নম্বর।`}
        action={
          <Link href={`/past-exams/${e.slug || e.id}`} className={btn.ghost}>
            প্রশ্নপত্র
          </Link>
        }
        tabs={TABS}
        tab={tab}
        onTab={setTab}
      />
      <PageBody>
        {qs.length === 0 && tab < 2 && <p className="text-muted">এই প্রশ্নপত্রে কোনো MCQ নেই।</p>}

        {tab === 0 && marked > 0 && (
          <section aria-label="সম্ভাব্য নম্বর" className="flex flex-col gap-4">
            <div className="flex flex-wrap items-end gap-x-10 gap-y-4">
              <p>
                <span className="block text-sm text-muted">আপনার সম্ভাব্য নম্বর</span>
                <strong className="font-display text-6xl leading-none text-print">{num2(score)}</strong>
                <span className="ml-1.5 text-lg text-muted">/ {num2(total)}</span>
              </p>
              <ul className="flex flex-wrap gap-x-6 gap-y-1 text-lg">
                <li className="flex items-center gap-2"><Mark good size={20} /><strong>{bn(right)}</strong> ঠিক</li>
                <li className="flex items-center gap-2"><Mark good={false} size={18} /><strong>{bn(wrong)}</strong> ভুল</li>
                <li><strong>{bn(counted.length - marked)}</strong> বাকি</li>
              </ul>
            </div>
            <CutOffBox cut={e.cut_off} total={e.total_marks} score={marked >= counted.length / 2 ? score : null} />
            <ResultCardButton data={{ title: e.title, score, total, correct: right, wrong, skipped: counted.length - marked }} />
          </section>
        )}
        {tab === 0 && marked === 0 && (
          <>
            <CutOffBox cut={e.cut_off} total={e.total_marks} />
            {qs.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-print-line bg-paper p-5">
                <p className="min-w-0 flex-[1_1_260px]">পরীক্ষাটি দিয়েছেন? হলে যা দাগিয়েছেন বসান, সম্ভাব্য নম্বর বলে দেব।</p>
                <button type="button" onClick={() => setTab(1)} className={btn.primary}>
                  আমার উত্তর বসান
                </button>
              </div>
            )}
          </>
        )}

        {tab === 0 && qs.length > 0 && (
          <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_330px]">
            <div className="flex min-w-0 flex-col gap-4">{cards(true)}</div>
            {sheet(true, "hidden max-h-[calc(100vh-220px)] xl:sticky xl:top-[128px] xl:flex")}
          </div>
        )}

        {tab === 1 && qs.length > 0 && (
          <>
            <div className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-5">
              <p className="max-w-[62ch]">হলে যে উত্তর দাগিয়েছেন সেটি দাগান। ভুল হলে আবার চাপলে মুছে যাবে। এই ব্রাউজারে সেভ থাকে, পরে এসেও শেষ করতে পারবেন।</p>
              <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
                <div role="group" aria-label="ভুলে কাটা" className="flex items-center gap-2">
                  <span className="text-sm font-bold">ভুলে কাটা</span>
                  {NEGATIVES.map((n) => (
                    <ChoiceBox key={n} on={negative === n} onClick={() => keep({ negative: n })} className="h-10 min-w-14 text-[14px]">
                      {n === 0 ? "নেই" : bn(n)}
                    </ChoiceBox>
                  ))}
                </div>
                <label className="flex items-center gap-2 text-sm font-bold">
                  প্রতি প্রশ্নে নম্বর
                  <input
                    type="number"
                    min={0.25}
                    max={10}
                    step={0.25}
                    value={per}
                    onChange={(x) => {
                      const v = Number(x.target.value);
                      if (v > 0 && v <= 10) keep({ per: v });
                    }}
                    className="h-10 w-20 rounded-lg border border-line bg-surface px-2.5 text-base font-normal"
                  />
                </label>
                <label className="flex min-h-10 items-center gap-2">
                  <input type="checkbox" checked={sheetOnly} onChange={(x) => setSheetOnly(x.target.checked)} className="h-5 w-5 accent-[var(--pen)]" />
                  শুধু উত্তরপত্র দেখান
                </label>
                {Object.keys(mine).length > 0 && (
                  <button type="button" onClick={() => confirm("দাগানো সব উত্তর মুছবেন?") && keep({ mine: {} })} className="min-h-10 font-semibold text-brand underline underline-offset-4">
                    সব মুছুন
                  </button>
                )}
              </div>
              {cancelled > 0 && <p className="text-sm text-muted">বাতিল হওয়া {bn(cancelled)}টি প্রশ্ন হিসাবে ধরা হয়নি।</p>}
            </div>
            {sheetOnly ? (
              sheet(false, "", "sm:columns-2 xl:columns-3 gap-6")
            ) : (
              <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_330px]">
                <div className="flex min-w-0 flex-col gap-4">{cards(false)}</div>
                {sheet(false, "hidden max-h-[calc(100vh-220px)] xl:sticky xl:top-[128px] xl:flex")}
              </div>
            )}
            {marked > 0 && (
              <button
                type="button"
                onClick={() => {
                  setTab(0);
                  window.scrollTo({ top: 0 });
                }}
                className={`${btn.navy} h-12 self-start`}
              >
                নম্বর দেখুন
              </button>
            )}
          </>
        )}

        {tab === 2 && (
          <>
            <TelegramCard />
            <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-5">
              <strong className="text-lg">কোনো উত্তর নিয়ে সন্দেহ?</strong>
              <p className="leading-relaxed text-muted">
                টেলিগ্রাম গ্রুপে প্রশ্ন নম্বরসহ লিখুন, সবাই মিলে মিলিয়ে নিন। উত্তর ভুল মনে হলে প্রশ্নের পাতায় &quot;ভুল জানান&quot; দিয়ে আমাদের জানান।
              </p>
              {telegram ? (
                <a href={telegram} target="_blank" rel="noopener noreferrer" className={`${btn.outline} self-start`}>
                  <Icon name="send" size={17} /> গ্রুপে আলোচনা করুন
                </a>
              ) : (
                <span className="text-sm text-muted">টেলিগ্রাম গ্রুপের লিংক শীঘ্রই যোগ হবে।</span>
              )}
            </div>
          </>
        )}
      </PageBody>
    </>
  );
}
