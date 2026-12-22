"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppPromo } from "@/components/ui/AppPromo";
import { Html, btn } from "@/components/ui/kit";
import { Icon } from "@/components/ui/Icon";
import { bn } from "@/lib/bn";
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

  // Timer
  useEffect(() => {
    if (result) return;
    const t = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [result]);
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

  return (
    <div className="flex flex-col gap-4">
      <div className="sticky top-[72px] z-10 flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-line bg-surface p-4 shadow-card">
        <div className="flex min-w-0 flex-col">
          <h2 className="text-lg font-bold leading-snug">{title}</h2>
          <span className="text-[13px] text-muted">
            {note ?? `উত্তর দিয়েছেন ${bn(done)} / ${bn(questions.length)}`}
          </span>
        </div>
        <span
          role="timer"
          aria-label="বাকি সময়"
          className={`rounded-xl px-3.5 py-2 font-display text-2xl font-bold ${left < 60 ? "bg-brand-soft text-brand" : "bg-navy-soft text-navy"}`}
        >
          {clock(left)}
        </span>
      </div>

      {strict && warn > 0 && (
        <p role="alert" className="rounded-xl bg-amber-soft px-4 py-3 text-sm font-semibold text-amber">
          পরীক্ষার সময় অন্য ট্যাবে গিয়েছিলেন ({bn(warn)} বার)। ৩ বার হলে খাতা নিজে থেকে জমা হয়ে যাবে।
        </p>
      )}

      <nav aria-label="প্রশ্নের তালিকা" className="flex flex-wrap gap-1.5 rounded-[20px] border border-line bg-surface p-3">
        {questions.map((x, i) => {
          const a = answers[x.id];
          return (
            <button
              key={x.id}
              type="button"
              aria-label={`প্রশ্ন ${bn(i + 1)}${a ? ", উত্তর দেওয়া" : ""}`}
              aria-current={i === cur ? "true" : undefined}
              onClick={() => setCur(i)}
              className={`h-10 w-10 rounded-lg text-sm font-semibold ${
                i === cur ? "ring-2 ring-red" : ""
              } ${a ? "bg-logo text-white" : "bg-bg text-ink"}`}
            >
              {bn(i + 1)}
            </button>
          );
        })}
      </nav>

      <article className="flex flex-col gap-4 rounded-[20px] border border-line bg-surface p-5 md:p-6">
        <span className="text-sm font-bold text-navy">
          প্রশ্ন {bn(cur + 1)} / {bn(questions.length)}
          {q.section ? ` · ${q.section}` : ""}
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
                className={`flex min-h-[50px] w-full items-center gap-3 rounded-[14px] border px-3.5 py-2 text-left ${
                  on ? "border-navy bg-navy-soft" : "border-line bg-surface hover:border-navy"
                }`}
              >
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] text-sm font-bold ${on ? "bg-navy text-surface" : "bg-navy-soft text-navy"}`}>
                  {LETTERS[i] ?? o.key}
                </span>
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
      <div className="flex flex-col items-center gap-3 rounded-[20px] border border-line bg-surface p-8 text-center">
        <strong className="text-xl">খাতা জমা হয়েছে</strong>
        <span className="text-muted">{r.message ?? "ফলাফল প্রকাশের সময় হলে এখানে আর ড্যাশবোর্ডে দেখতে পাবেন।"}</span>
        <Link href="/dashboard" className={btn.navy}>
          আমার ড্যাশবোর্ড
        </Link>
      </div>
    );
  }
  const stats: [string, string][] = [
    ["সঠিক", bn(r.correct)],
    ["ভুল", bn(r.wrong)],
    ["বাদ", bn(r.skipped)],
    ...(r.rank ? ([["র‍্যাঙ্ক", `${bn(r.rank)} / ${bn(r.participants ?? 0)}`]] as [string, string][]) : []),
  ];
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-6 rounded-[20px] bg-deep p-6 text-white">
        <div className="flex flex-col">
          <span className="text-sm text-[#C9D8EA]">{title} · ফলাফল</span>
          <strong className="font-display text-5xl">{bn(Math.round(r.score * 100) / 100)}</strong>
          <span className="text-sm text-[#C9D8EA]">
            {bn(r.total_marks)} নম্বরের মধ্যে · {bn(r.percent)}%
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {stats.map(([t, v]) => (
            <div key={t} className="min-w-[84px] rounded-xl bg-white/10 px-3.5 py-2.5 text-center">
              <span className="block text-xs text-[#C9D8EA]">{t}</span>
              <strong className="text-lg">{v}</strong>
            </div>
          ))}
        </div>
      </div>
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
              <article key={q.id} className="flex flex-col gap-2 rounded-[20px] border border-line bg-surface p-5">
                <div className="font-semibold leading-relaxed">
                  <span className="text-navy">{bn(q.number ?? i + 1)}. </span>
                  <Html html={q.text} className="inline" />
                </div>
                <span className={`text-sm font-semibold ${q.is_correct ? "text-ok" : q.selected ? "text-brand" : "text-muted"}`}>
                  {q.selected ? `আপনার উত্তর: ${letter(q.selected)}) ` : "উত্তর দেননি"}
                  {mine && <Html html={mine.text} className="inline" />}
                </span>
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
