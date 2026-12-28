"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnswerSheet, Bubble, Mark } from "@/components/omr/Sheet";
import { AppPromo } from "@/components/ui/AppPromo";
import { Html, btn } from "@/components/ui/kit";
import { Icon } from "@/components/ui/Icon";
import { bn, nth } from "@/lib/bn";
import { ResultCardButton } from "./ResultCard";
import type { Question, Result } from "@/lib/types";

export type Answers = Record<string, string>;

/** Shown by position: the server may shuffle the options, and the answer still goes back by key. */
const LETTERS = ["A", "B", "C", "D", "E"];

/** Grade questions whose answers are known (custom tests, past papers). */
export function gradeLocally(questions: Question[], answers: Answers, negative = 0, perQuestion = 1): Result {
  let correct = 0;
  let wrong = 0;
  const qs = questions.map((q) => {
    const sel = answers[q.id] ?? null;
    const ok = sel !== null && sel === q.correct;
    if (sel !== null) {
      if (ok) correct++;
      else wrong++;
    }
    return { ...q, selected: sel, is_correct: sel === null ? null : ok };
  });
  const total = questions.length * perQuestion;
  const score = Math.max(0, correct * perQuestion - wrong * negative);
  return {
    score,
    total_marks: total,
    percent: total ? Math.round((score / total) * 100) : 0,
    correct,
    wrong,
    skipped: questions.length - correct - wrong,
    total_questions: questions.length,
    answers_visible: true,
    questions: qs,
  };
}

const clock = (s: number) => `${bn(String(Math.floor(s / 60)).padStart(2, "0"))}:${bn(String(s % 60).padStart(2, "0"))}`;

/**
 * Timed test: question list, one question at a time, auto-submit at 0.
 * `strict` (live exams): leaving the tab is warned about, and the third time the paper is submitted.
 */
export function TestRunner({
  title,
  note,
  questions,
  seconds,
  onSubmit,
  onSave,
  strict = false,
  onAgain,
  againLabel = "আবার দিন",
  afterResult,
}: {
  title: string;
  note?: string;
  questions: Question[];
  seconds: number;
  onSubmit: (answers: Answers) => Promise<Result>;
  onSave?: (answers: Answers) => void;
  strict?: boolean;
  onAgain?: () => void;
  againLabel?: string;
  afterResult?: React.ReactNode;
}) {
  const [answers, setAnswers] = useState<Answers>(() =>
    Object.fromEntries(questions.filter((q) => q.selected).map((q) => [String(q.id), q.selected as string])),
  );
  const [cur, setCur] = useState(0);
  const [left, setLeft] = useState(seconds);
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warn, setWarn] = useState(0);
  const answersRef = useRef(answers);
  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);
  const doneRef = useRef(false);

  const submit = useCallback(async () => {
    if (doneRef.current) return;
    doneRef.current = true;
    setBusy(true);
    setError(null);
    try {
      setResult(await onSubmit(answersRef.current));
    } catch (e) {
      doneRef.current = false;
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }, [onSubmit]);

  // Timer: counted from a fixed end time, so a throttled background tab, or a page left and opened again
  // (the router keeps it, with its timers stopped), still shows the real time left.
  const endsAt = useRef<number | null>(null);
  useEffect(() => {
    if (result) return;
    if (endsAt.current === null) endsAt.current = Date.now() + seconds * 1000;
    const end = endsAt.current;
    const tick = () => setLeft(Math.max(0, Math.ceil((end - Date.now()) / 1000)));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [result, seconds]);
  useEffect(() => {
    if (left === 0 && !result) submit();
  }, [left, result, submit]);

  // Save answers every 15 s (signed-in exams)
  useEffect(() => {
    if (!onSave || result) return;
    let saved = answersRef.current;
    const save = () => {
      if (saved === answersRef.current) return; // nothing changed since the last save
      saved = answersRef.current;
      onSave(saved);
    };
    const onHide = () => document.visibilityState === "hidden" && save();
    const t = setInterval(save, 15000);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", onHide);
      if (!doneRef.current) save(); // leaving the page mid-test: keep the latest answers (not after submitting)
    };
  }, [onSave, result]);

  // Live exams: count tab switches
  useEffect(() => {
    if (!strict || result) return;
    const onHide = () => {
      if (document.visibilityState === "hidden") setWarn((w) => w + 1);
    };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [strict, result]);
  useEffect(() => {
    if (strict && warn >= 3) submit();
  }, [strict, warn, submit]);

  // Hides the sticky track bar (globals.css) while the test runs
  useEffect(() => {
    if (result) return;
    document.documentElement.dataset.testing = "1";
    return () => {
      delete document.documentElement.dataset.testing;
    };
  }, [result]);

  // The score is at the top; the submit button was at the bottom
  useEffect(() => {
    if (result) window.scrollTo({ top: 0 });
  }, [result]);

  // Leaving mid-test asks first
  useEffect(() => {
    if (result) return;
    const stop = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", stop);
    return () => window.removeEventListener("beforeunload", stop);
  }, [result]);

  if (result) return <ResultView title={title} r={result} onAgain={onAgain} againLabel={againLabel} extra={afterResult} />;

  const q = questions[cur];
  const done = Object.keys(answers).length;
  if (!q)
    return (
      <p role="status" className="rounded-xl border border-line bg-surface p-6 text-center text-[15px] text-muted">
        এই পরীক্ষায় এখনো কোনো প্রশ্ন যোগ করা হয়নি। পরে আবার দেখুন।
      </p>
    );

  return (
    <div className="flex flex-col gap-4">
      <div className="sticky top-[72px] z-10 flex items-center justify-between gap-3 rounded-lg border border-line bg-surface px-4 py-3 shadow-card">
        <div className="flex min-w-0 flex-col">
          <h2 className="line-clamp-2 text-base font-bold leading-snug sm:text-lg">{title}</h2>
          <span className="text-[13px] text-muted">
            {note ?? `উত্তর দিয়েছেন ${bn(done)} / ${bn(questions.length)}`}
          </span>
        </div>
        <span
          role="timer"
          aria-label="বাকি সময়"
          className={`shrink-0 font-display text-3xl font-bold tabular-nums ${left < 60 ? "text-brand" : "text-ink"}`}
        >
          {clock(left)}
        </span>
      </div>

      {strict && warn > 0 && (
        <p role="alert" className="rounded-xl bg-amber-soft px-4 py-3 text-sm font-semibold text-amber">
          পরীক্ষার সময় অন্য ট্যাবে গিয়েছিলেন ({bn(warn)} বার)। ৩ বার হলে খাতা নিজে থেকে জমা হয়ে যাবে।
        </p>
      )}

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
      <nav aria-label="প্রশ্নের তালিকা" className="flex max-h-[152px] flex-wrap gap-1.5 overflow-y-auto rounded-md border border-print-line bg-paper p-3 xl:hidden">
        {questions.map((x, i) => {
          const a = answers[x.id];
          return (
            <button
              key={x.id}
              type="button"
              aria-label={`প্রশ্ন ${bn(i + 1)}${a ? ", উত্তর দেওয়া" : ""}`}
              aria-current={i === cur ? "true" : undefined}
              onClick={() => setCur(i)}
              className={`h-10 w-10 rounded-full border-[1.5px] text-sm font-semibold ${
                i === cur ? "outline-2 outline-offset-1 outline-ink" : ""
              } ${a ? "border-pen bg-pen text-surface" : "border-print text-print"}`}
            >
              {bn(i + 1)}
            </button>
          );
        })}
      </nav>

      <article className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-5 md:p-6">
        <span className="text-sm font-bold text-print">
          প্রশ্ন {bn(cur + 1)} / {bn(questions.length)}
          {q.section ? `, ${q.section}` : ""}
        </span>
        <h3 className="text-lg font-semibold leading-relaxed">
          <Html html={q.text} />
        </h3>
        <div className="flex flex-col gap-2">
          {q.options.map((o, i) => {
            const on = answers[q.id] === o.key;
            return (
              <button
                key={o.key}
                type="button"
                aria-pressed={on}
                onClick={() => setAnswers((a) => ({ ...a, [q.id]: o.key }))}
                className={`flex min-h-[50px] w-full items-center gap-3 rounded-lg border px-3.5 py-2 text-left ${
                  on ? "border-pen bg-navy-soft" : "border-line bg-surface hover:border-navy"
                }`}
              >
                <Bubble label={LETTERS[i] ?? o.key} state={on ? "ink" : "empty"} />
                <Html html={o.text} className="min-w-0 flex-1" />
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap gap-2 border-t border-line pt-4">
          <button type="button" disabled={cur === 0} onClick={() => setCur(cur - 1)} className={btn.ghost}>
            <Icon name="chevLeft" size={16} stroke={2.4} />
            আগের প্রশ্ন
          </button>
          <button type="button" disabled={cur === questions.length - 1} onClick={() => setCur(cur + 1)} className={btn.ghost}>
            পরের প্রশ্ন
            <Icon name="chevRight" size={16} stroke={2.4} />
          </button>
          {answers[q.id] && (
            <button
              type="button"
              onClick={() =>
                setAnswers((a) => {
                  const n = { ...a };
                  delete n[q.id];
                  return n;
                })
              }
              className={btn.ghost}
            >
              উত্তর বাদ দিন
            </button>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              if (done < questions.length && !confirm(`${bn(questions.length - done)}টি প্রশ্নের উত্তর দেননি। তবুও জমা দেবেন?`)) return;
              submit();
            }}
            className={`${btn.primary} ml-auto`}
          >
            {busy ? "জমা হচ্ছে…" : "জমা দিন"}
          </button>
        </div>
        {error && (
          <p role="alert" className="text-sm font-semibold text-brand">
            {error}
          </p>
        )}
      </article>
      <AnswerSheet
        className="hidden max-h-[calc(100vh-190px)] xl:sticky xl:top-[158px] xl:flex"
        note={`${bn(done)} / ${bn(questions.length)}`}
        labels={LETTERS}
        current={cur}
        rows={questions.map((x, i) => ({ id: x.id, no: i + 1, options: x.options.map((o) => o.key), picked: answers[x.id] }))}
        onRow={setCur}
        onPick={(r, key) => {
          setCur(questions.findIndex((x) => x.id === r.id));
          setAnswers((a) => ({ ...a, [r.id]: key }));
        }}
      />
      </div>
    </div>
  );
}

export function ResultView({
  title,
  r,
  onAgain,
  againLabel = "আবার দিন",
  extra,
}: {
  title: string;
  r: Result;
  onAgain?: () => void;
  againLabel?: string;
  extra?: React.ReactNode;
}) {
  if (r.result_published === false) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-line bg-surface p-8 text-center">
        <strong className="text-xl">খাতা জমা হয়েছে</strong>
        <span className="text-muted">{r.message ?? "ফলাফল প্রকাশের সময় হলে এখানে আর ড্যাশবোর্ডে দেখতে পাবেন।"}</span>
        <Link href="/dashboard" className={btn.navy}>
          আমার ড্যাশবোর্ড
        </Link>
      </div>
    );
  }
  const score = bn(Math.round(r.score * 100) / 100);
  return (
    <div className="flex flex-col gap-5">
      <section aria-label="ফলাফল" className="relative flex flex-wrap items-center gap-x-10 gap-y-6 rounded-md border border-print-line bg-paper py-6 pl-10 pr-5 md:pr-8">
        <span aria-hidden="true" className="timing-y absolute inset-y-5 left-3 w-2.5" />
        <div className="relative flex h-[168px] w-[184px] shrink-0 flex-col items-center justify-center font-display font-bold text-print">
          <svg aria-hidden="true" viewBox="0 0 184 168" className="absolute inset-0" fill="none" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round">
            <path className="ink" pathLength={1} d="M150 34 C118 4 52 4 24 44 C-4 88 22 150 84 158 C146 164 182 118 172 74 C166 44 138 20 98 14" />
          </svg>
          <strong className={`${score.length > 5 ? "text-4xl" : "text-5xl"} leading-none`}>{score}</strong>
          <span className="my-1.5 h-[3px] w-16 bg-print" />
          <span className="text-2xl leading-none">{bn(r.total_marks)}</span>
        </div>
        <div className="flex min-w-0 flex-[1_1_260px] flex-col gap-3">
          <h2 className="text-2xl font-bold leading-tight">{title}</h2>
          <ul className="flex flex-wrap gap-x-7 gap-y-2 text-lg">
            <li className="flex items-center gap-2"><Mark good size={22} /><strong>{bn(r.correct)}</strong> ঠিক</li>
            <li className="flex items-center gap-2"><Mark good={false} size={20} /><strong>{bn(r.wrong)}</strong> ভুল</li>
            <li className="flex items-center gap-2"><strong>{bn(r.skipped)}</strong> বাদ</li>
          </ul>
          {r.rank ? (
            <p>
              মেধাতালিকায় <strong className="text-pen">{nth(r.rank)}</strong>, {bn(r.participants ?? 0)} জনের মধ্যে
            </p>
          ) : null}
        </div>
      </section>
      <ResultCardButton data={{ title, score: r.score, total: r.total_marks, correct: r.correct, wrong: r.wrong, skipped: r.skipped, rank: r.rank, participants: r.participants }} />
      {extra}
      <AppPromo kind="result" />
      {r.questions && r.questions.length > 0 && (
        <>
          <h3 className="text-xl font-bold">উত্তর মিলিয়ে দেখুন</h3>
          {r.questions.map((q, i) => {
            const letter = (key: string | null | undefined) => LETTERS[q.options.findIndex((o) => o.key === key)] ?? key;
            const right = q.options.find((o) => o.key === q.correct);
            const mine = q.options.find((o) => o.key === q.selected);
            return (
              <article key={q.id} className={`relative flex flex-col gap-2 rounded-xl border bg-surface p-5 ${q.selected ? "border-line pr-14" : "border-dashed border-amber"}`}>
                {q.selected && <span className="absolute right-4 top-4"><Mark good={!!q.is_correct} size={28} /></span>}
                {!q.selected && <span className="self-start rounded-md bg-amber-soft px-2.5 py-1 text-sm font-semibold text-amber">উত্তর দেননি</span>}
                <div className="font-semibold leading-relaxed">
                  <span className="text-print">{bn(q.number ?? i + 1)}. </span>
                  <Html html={q.text} className="inline" />
                </div>
                {q.selected && (
                  <span className={`text-sm font-semibold ${q.is_correct ? "text-ok" : "text-brand"}`}>
                    আপনার উত্তর: {letter(q.selected)}) {mine && <Html html={mine.text} className="inline" />}
                  </span>
                )}
                {right && (
                  <span className="text-sm text-ok">
                    সঠিক: {letter(right.key)}) <Html html={right.text} className="inline" />
                  </span>
                )}
                {q.explanation && (
                  <div className="rounded-xl bg-amber-soft px-3.5 py-2.5 text-sm leading-relaxed">
                    <Html html={q.explanation} />
                  </div>
                )}
              </article>
            );
          })}
        </>
      )}
      <div className="flex flex-wrap gap-2">
        {onAgain && (
          <button type="button" onClick={onAgain} className={btn.navy}>
            {againLabel}
          </button>
        )}
        <Link href="/exams" className={btn.ghost}>
          অন্য টেস্ট বাছাই করুন
        </Link>
      </div>
    </div>
  );
}
