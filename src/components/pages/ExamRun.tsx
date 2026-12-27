"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { examMeta, fmtDate } from "@/components/exam/ExamCardView";
import { RoutineSyllabusBlock } from "@/components/exam/Routine";
import { TestRunner, type Answers } from "@/components/exam/TestRunner";
import { AppPromo } from "@/components/ui/AppPromo";
import { btn, ErrorBox, Html, Skeleton } from "@/components/ui/kit";
import { bn } from "@/lib/bn";
import { api } from "@/lib/client";
import { rememberGuestAttempt } from "@/lib/guest-attempts";
import type { ExamDetail, Paper, Result } from "@/lib/types";

/** The answers, plus null for each one that was given and then removed: the server keeps a saved answer until it is told null. */
function withCleared(given: Set<string>, answers: Answers) {
  for (const id of Object.keys(answers)) given.add(id);
  return Object.fromEntries([...given].map((id) => [id, answers[id] ?? null]));
}

/**
 * One exam: details first, then the paper.
 * Signed in → server attempt (start, autosave, submit, rank). Guest → guest paper, graded without saving.
 */
export function ExamRun({ id }: { id: string }) {
  const { user, ready } = useAuth();
  const [exam, setExam] = useState<ExamDetail | null>(null);
  const [paper, setPaper] = useState<Paper | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [startedAt, setStartedAt] = useState("");
  const given = useRef(new Set<string>()); // questions answered at any time in this attempt

  const load = useCallback(() => {
    setError(null);
    api<ExamDetail>(`exams/${id}`)
      .then(setExam)
      .catch((e) => setError(e.message));
  }, [id]);

  useEffect(() => {
    if (ready) load();
  }, [ready, load, user]);

  const start = async () => {
    setBusy(true);
    setError(null);
    try {
      const p = user ? await api<Paper>(`exams/${id}/start`, { method: "POST" }) : await api<Paper>(`exams/${id}/guest-paper`);
      setStartedAt(new Date().toISOString());
      given.current = new Set(p.questions.filter((q) => q.selected).map((q) => String(q.id)));
      setPaper(p);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const register = async () => {
    setBusy(true);
    setError(null);
    try {
      await api(`exams/${id}/register`, { method: "POST" });
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const submit = async (answers: Answers): Promise<Result> => {
    if (paper?.attempt_id) return api<Result>(`attempts/${paper.attempt_id}/submit`, { method: "POST", body: { answers: withCleared(given.current, answers) } });
    const r = await api<Result>(`exams/${id}/guest-submit`, { method: "POST", body: { answers, platform: "web" } });
    rememberGuestAttempt({ exam_id: Number(id), answers, started_at: startedAt, submitted_at: new Date().toISOString() });
    return r;
  };

  const save = useCallback(
    (answers: Answers) => {
      if (paper?.attempt_id) api(`attempts/${paper.attempt_id}/answers`, { method: "POST", body: { answers: withCleared(given.current, answers) } }).catch(() => {});
    },
    [paper],
  );

  if (error && !exam) return <ErrorBox text={error} onRetry={load} />;
  if (!exam) return <Skeleton rows={2} />;

  if (paper) {
    const secs = paper.seconds_left ?? (paper.exam.duration_minutes ?? exam.duration_minutes) * 60;
    return (
      <TestRunner
        title={exam.title}
        questions={paper.questions.map((q) => ({ ...q, id: q.id }))}
        seconds={secs}
        onSubmit={submit}
        onSave={paper.attempt_id ? save : undefined}
        strict={exam.mode === "live"}
        afterResult={
          !user && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-navy-soft p-4">
              <span className="text-[15px]">ফলাফল সেভ করে র‍্যাঙ্ক আর অগ্রগতি দেখতে লগইন করুন। এই টেস্টটিও তখন আপনার অ্যাকাউন্টে উঠে যাবে।</span>
              <Link href={`/login?next=/exams/${id}`} className={btn.navy}>
                লগইন করুন
              </Link>
            </div>
          )
        }
      />
    );
  }

  const me = exam.me;
  const live = exam.mode === "live";
  const needLogin = !user && (!exam.guest_allowed || live);
  const canStart = user ? (me?.can_start ?? exam.state !== "upcoming") : exam.guest_allowed && !live;
  const reason = user ? me?.blocked_reason : exam.guest_blocker;

  return (
    <div className="flex flex-col gap-4">
      <AppPromo kind={live ? "live" : "exam"} />
      <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-6">
        <h1 className="text-[28px] font-bold leading-tight">{exam.title}</h1>
        <span className="text-[15px] text-muted">{examMeta(exam)}</span>
        {exam.starts_at && (
          <span className="text-[15px]">
            শুরু: <strong>{fmtDate(exam.starts_at)}</strong>
            {exam.ends_at && <>, শেষ: {fmtDate(exam.ends_at)}</>}
          </span>
        )}
        {exam.sections.length > 1 && (
          <div className="flex flex-wrap gap-1.5">
            {exam.sections.map((s) => (
              <span key={s.name} className="rounded-md bg-bg px-2 py-1 text-[13px]">
                {s.name}, {bn(s.questions)}টি
              </span>
            ))}
          </div>
        )}
        {exam.instructions && (
          <div className="rounded-xl bg-bg p-4 text-[15px] leading-relaxed">
            <Html html={exam.instructions} />
          </div>
        )}
        {live && <p className="text-sm text-muted">পরীক্ষার সময় ট্যাব বা উইন্ডো বদলালে সতর্কতা আসবে, ৩ বার বদলালে খাতা নিজে থেকে জমা হয়ে যাবে।</p>}
        {error && <ErrorBox text={error} />}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {needLogin ? (
            <Link href={`/login?next=/exams/${id}`} className={btn.navy}>
              পরীক্ষা দিতে লগইন করুন
            </Link>
          ) : (
            <>
              {live && exam.registration_required && !me?.registered && (
                <button type="button" onClick={register} disabled={busy} className={btn.outline}>
                  রেজিস্টার করুন
                </button>
              )}
              {live && me?.registered && <span className="font-semibold text-ok">রেজিস্ট্রেশন হয়েছে</span>}
              <button type="button" onClick={start} disabled={busy || !canStart} className={btn.primary}>
                {busy ? "অপেক্ষা করুন…" : me?.open_attempt_id ? "যেখানে থেমেছিলেন সেখান থেকে" : "পরীক্ষা শুরু করুন"}
              </button>
            </>
          )}
          {reason && !canStart && <span className="text-sm text-muted">{reason}</span>}
        </div>
      </div>
      {exam.routine && <RoutineSyllabusBlock routine={exam.routine} />}
    </div>
  );
}
