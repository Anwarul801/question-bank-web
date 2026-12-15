"use client";

import { useEffect, useState } from "react";
import { gradeLocally, TestRunner } from "@/components/exam/TestRunner";
import { QuestionCard } from "@/components/question/QuestionCard";
import { btn } from "@/components/ui/kit";
import { bn } from "@/lib/bn";
import type { PastExamDetail } from "@/lib/types";

/** A past paper: read it with answers, or sit it as a timed test (graded in the browser). */
export function PastPaper({ exam }: { exam: PastExamDetail }) {
  const mcq = exam.questions.filter((q) => q.type === "mcq" && q.options.length);
  const [mode, setMode] = useState<"read" | "practice" | "test">("read");
  const [run, setRun] = useState(0);

  useEffect(() => {
    if (new URLSearchParams(location.search).get("practice") && mcq.length) setMode("test");
  }, [mcq.length]);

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
        {mcq.length > 0 && (
          <button type="button" onClick={() => setMode("test")} className={`${btn.primary} ml-auto`}>
            পরীক্ষা হিসেবে দিন ({bn(mcq.length)}টি MCQ)
          </button>
        )}
      </div>
      {exam.questions.map((q, i) => (
        <QuestionCard key={`${mode}-${q.id}`} q={q} no={q.number ?? i + 1} mode={mode === "practice" ? "practice" : "read"} />
      ))}
    </div>
  );
}
