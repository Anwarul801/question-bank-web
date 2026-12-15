"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ErrorBox, PageBody, PageHead, Skeleton } from "@/components/ui/kit";
import { Icon } from "@/components/ui/Icon";
import { bn } from "@/lib/bn";
import { api } from "@/lib/client";
import type { PastExamDetail, Question } from "@/lib/types";
import { ChoiceBox, McqCard, num2, Seg, TelegramCard, useTelegramUrl } from "./shared";

/** The question's number on the printed paper (written questions skipped in the list don't shift it). */
const paperNo = (q: Question, i: number) => (Number.isFinite(Number(q.number)) && q.number ? Number(q.number) : i + 1);

const NEGATIVES = [0, 0.25, 0.5];

/**
 * After a real exam: its paper with every answer and explanation, tap what you marked in the hall and get
 * your likely score (with negative marking). Talk it over in the Telegram group.
 */
export function DiscussionView({ id }: { id: string }) {
  const [exam, setExam] = useState<{ id: string; data: PastExamDetail } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const [mine, setMine] = useState<Record<number, string>>({});
  const [tab, setTab] = useState(0); // সমাধান · আমার নম্বর · আলোচনা
  const [negative, setNegative] = useState(0.25);
  const telegram = useTelegramUrl();

  useEffect(() => {
    let live = true;
    api<PastExamDetail>(`past-exams/${id}`)
      .then((d) => live && setExam({ id, data: d }))
      .catch((e: Error) => live && setError(e.message));
    return () => {
      live = false;
    };
  }, [id, tick]);

  const e = exam?.id === id ? exam.data : null;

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

  const qs = (e.questions ?? []).filter((q) => q.options?.length);
  const right = qs.filter((q) => mine[q.id] === q.correct).length;
  const marked = Object.keys(mine).length;
  const wrong = marked - right;
  const score = right - wrong * negative;

  const stat = (value: string, label: string, cls: string) => (
    <div className="flex flex-1 flex-col items-center gap-0.5 rounded-2xl bg-bg px-2 py-3 text-center">
      <span className={`text-2xl font-bold tabular-nums ${cls}`}>{value}</span>
      <span className="text-[12.5px] text-muted">{label}</span>
    </div>
  );

  return (
    <>
      <PageHead icon="chat" title="সমাধান ও আলোচনা" sub={e.title} />
      <PageBody>
        <div className="mx-auto flex w-full max-w-[900px] flex-col gap-4">
          <div className="flex flex-col gap-4 rounded-[20px] border border-line bg-surface p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex min-w-0 flex-col gap-1">
                <strong className="text-xl">{e.title}</strong>
                <span className="text-[14px] text-muted">
                  {[e.institution?.name, `${bn(qs.length)}টি MCQ`, e.year ? bn(e.year) : null].filter(Boolean).join(" · ")}
                </span>
              </div>
              <Link href={`/past-exams/${e.id}`} className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line px-3.5 text-sm font-semibold text-ink hover:border-navy">
                <Icon name="file" size={16} /> প্রশ্নপত্র
              </Link>
            </div>
            {marked > 0 && (
              <div className="flex gap-2">
                {stat(num2(score), "সম্ভাব্য নম্বর", "text-navy")}
                {stat(bn(right), "সঠিক", "text-ok")}
                {stat(bn(wrong), "ভুল", "text-brand")}
                {stat(bn(qs.length - marked), "বাকি", "text-muted")}
              </div>
            )}
          </div>

          <div className="sticky top-[78px] z-10 rounded-2xl bg-bg/90 py-1 backdrop-blur">
            <Seg labels={["সমাধান", "আমার নম্বর", "আলোচনা"]} value={tab} onChange={setTab} />
          </div>

          {tab === 0 && (qs.length ? qs.map((q, i) => <McqCard key={`sol-${q.id}`} q={q} no={paperNo(q, i)} selected={mine[q.id]} reveal />) : <p className="text-muted">এই প্রশ্নপত্রে কোনো MCQ নেই।</p>)}

          {tab === 1 && (
            <>
              <div className="flex flex-col gap-3 rounded-[20px] border border-line bg-surface p-4.5">
                <p className="text-[14.5px] text-muted">হলে যে উত্তর দাগিয়েছেন সেটি চাপুন। উত্তর দেখাবে না, শেষে নম্বর দেখাবে।</p>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold">ভুলে কাটা:</span>
                  {NEGATIVES.map((n) => (
                    <ChoiceBox key={n} on={negative === n} onClick={() => setNegative(n)} className="h-9 min-w-16 text-[14px]">
                      {n === 0 ? "নেই" : bn(n)}
                    </ChoiceBox>
                  ))}
                  {marked > 0 && (
                    <button type="button" onClick={() => setMine({})} className="ml-auto text-sm font-semibold text-brand">
                      সব মুছুন
                    </button>
                  )}
                </div>
              </div>
              {qs.map((q, i) => (
                <McqCard key={`mine-${q.id}`} q={q} no={paperNo(q, i)} selected={mine[q.id]} onPick={(k) => setMine((m) => ({ ...m, [q.id]: k }))} />
              ))}
              {marked > 0 && (
                <button type="button" onClick={() => setTab(0)} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-navy font-semibold text-surface">
                  <Icon name="check" size={18} /> সমাধানের সাথে মিলিয়ে দেখুন
                </button>
              )}
            </>
          )}

          {tab === 2 && (
            <>
              <TelegramCard />
              <div className="flex flex-col gap-3 rounded-[20px] border border-line bg-surface p-5">
                <strong className="text-lg">কোনো উত্তর নিয়ে সন্দেহ?</strong>
                <p className="leading-relaxed text-muted">
                  টেলিগ্রাম গ্রুপে প্রশ্ন নম্বরসহ লিখুন, সবাই মিলে মিলিয়ে নিন। উত্তর ভুল মনে হলে প্রশ্নের পাতায় &quot;ভুল জানান&quot; দিয়ে আমাদের জানান।
                </p>
                {telegram ? (
                  <a href={telegram} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center gap-2 self-start rounded-xl border border-[#229ED9] px-4 font-semibold text-[#229ED9] hover:text-[#229ED9]">
                    <Icon name="send" size={17} /> গ্রুপে আলোচনা করুন
                  </a>
                ) : (
                  <span className="text-sm text-muted">টেলিগ্রাম গ্রুপের লিংক শীঘ্রই যোগ হবে।</span>
                )}
              </div>
            </>
          )}
        </div>
      </PageBody>
    </>
  );
}
