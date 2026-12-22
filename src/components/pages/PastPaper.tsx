"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { gradeLocally, TestRunner } from "@/components/exam/TestRunner";
import { QuestionCard } from "@/components/question/QuestionCard";
import { AppPromo } from "@/components/ui/AppPromo";
import { btn, ErrorBox } from "@/components/ui/kit";
import { bn } from "@/lib/bn";
import { api } from "@/lib/client";
import type { PastExamDetail } from "@/lib/types";

/**
 * A past paper: read it with answers, or sit it as a timed test (graded in the browser).
 * The page itself holds only the first questions; the rest come from the API, where they count towards the
 * daily reading limit: at once for a signed-in learner, on a tap for a guest.
 */
export function PastPaper({ exam }: { exam: PastExamDetail & { questions_total: number } }) {
  const { user, ready } = useAuth();
  const [full, setFull] = useState<PastExamDetail["questions"] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const complete = full !== null || exam.questions.length >= exam.questions_total;
  const left = exam.questions_total - exam.questions.length;
  const questions = full ?? exam.questions;
  const mcqTotal = exam.type_counts?.mcq ?? 0;
  const mcq = questions.filter((q) => q.type === "mcq" && q.options.length);
  const [mode, setMode] = useState<"read" | "practice" | "test">("read");
  const [run, setRun] = useState(0);

  const load = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      setFull((await api<PastExamDetail>(`past-exams/${exam.id}`)).questions);
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  }, [exam.id]);

  /** Sit the paper: the whole paper is needed first. */
  const sit = async () => {
    if (complete || (await load())) setMode("test");
  };

  const [opened, setOpened] = useState(false);
  useEffect(() => {
    if (!ready || opened) return;
    setOpened(true);
    const practice = !!new URLSearchParams(location.search).get("practice") && mcqTotal > 0;
    if (complete) {
      if (practice) setMode("test");
    } else if (practice || user) {
      load().then((ok) => ok && practice && setMode("test"));
    }
  }, [ready, opened, user, complete, mcqTotal, load]);

  if (mode === "test") {
    const minutes = exam.duration_minutes || Math.max(10, Math.round(mcq.length * 0.6));
    return (
      <TestRunner
        key={run}
        title={exam.title}
        questions={mcq.map((q) => ({ ...q, selected: null }))}
        seconds={minutes * 60}
        onSubmit={async (a) => gradeLocally(mcq, a, 0.25)}
        onAgain={() => setRun(run + 1)}
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-surface p-3">
        <div role="group" aria-label="মোড" className="flex gap-1 rounded-xl bg-bg p-1">
          {(["read", "practice"] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => setMode(m)}
              className={`h-[38px] rounded-[9px] px-3.5 text-sm font-semibold ${mode === m ? "bg-surface text-navy shadow-card" : "text-muted"}`}
            >
              {m === "read" ? "পড়ার মোড" : "প্র্যাকটিস মোড"}
            </button>
          ))}
        </div>
        {(complete ? mcq.length : mcqTotal) > 0 && (
          <button type="button" onClick={sit} disabled={busy} className={`${btn.primary} ml-auto`}>
            পরীক্ষা হিসেবে দিন ({bn(complete ? mcq.length : mcqTotal)}টি MCQ)
          </button>
        )}
      </div>
      <AppPromo />
      {questions.map((q, i) => (
        <QuestionCard key={`${mode}-${q.id}`} q={q} no={q.number ?? i + 1} mode={mode === "practice" ? "practice" : "read"} />
      ))}
      {error && <ErrorBox text={error} onRetry={load} />}
      {!complete && !error && (
        <button type="button" onClick={load} disabled={busy} className={`${btn.navy} self-center`}>
          {busy ? "লোড হচ্ছে…" : `বাকি ${bn(left)}টি প্রশ্ন দেখুন`}
        </button>
      )}
    </div>
  );
}
