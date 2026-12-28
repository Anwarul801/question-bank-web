"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { QuestionCard } from "@/components/question/QuestionCard";
import { useActiveTrack } from "@/components/track/TrackProvider";
import { Icon } from "@/components/ui/Icon";
import { AppPromo } from "@/components/ui/AppPromo";
import { btn, ErrorBox, ExamSelect, PageBody, PageHead } from "@/components/ui/kit";
import { bn } from "@/lib/bn";
import { api } from "@/lib/client";
import type { Question, SubjectDetail, TrackDetail } from "@/lib/types";

const COUNTS = [10, 20, 30, 50] as const;
const num = (v: string | null) => (v && /^\d+$/.test(v) ? Number(v) : null);

/**
 * দ্রুত প্র্যাকটিস (app PracticeScreen): random MCQs from the track, a subject or a topic. One question at a
 * time with the answer shown at once (saved to study progress), then the score.
 * URL: ?subject_id &topic_id &sub_topic_id &count &title &start=1 (start straight away).
 */
export function PracticeView() {
  const params = useSearchParams();
  const track = useActiveTrack();
  const [subjects, setSubjects] = useState<TrackDetail["subjects"]>([]);
  const [topics, setTopics] = useState<SubjectDetail["topics"]>([]);
  const [subject, setSubject] = useState<number | null>(() => num(params.get("subject_id")));
  const [topic, setTopic] = useState<number | null>(() => num(params.get("topic_id")));
  const [subTopic] = useState<number | null>(() => num(params.get("sub_topic_id")));
  const [count, setCount] = useState<number>(() => {
    const c = num(params.get("count"));
    return c && c >= 1 && c <= 50 ? c : 20;
  });
  const [qs, setQs] = useState<Question[] | null>(null);
  const [at, setAt] = useState(0);
  const [res, setRes] = useState<Record<number, boolean>>({});
  const [finished, setFinished] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  const top = useRef<HTMLDivElement>(null);
  const autoStarted = useRef(false);
  const title = params.get("title");
  const subjectRef = useRef(subject);
  useEffect(() => {
    subjectRef.current = subject;
  }, [subject]);

  // Wait for the saved track (not the IT Jobs fallback), else a subject from the link could be dropped as "not in this track".
  useEffect(() => {
    if (!track.id || !track.ready) return;
    let live = true;
    api<TrackDetail>(`tracks/${track.id}`)
      .then((t) => {
        if (!live) return;
        setSubjects(t.subjects.filter((s) => s.mcq > 0));
        // Another track picked: a subject from the old one no longer applies.
        if (subjectRef.current && !t.subjects.some((s) => s.id === subjectRef.current)) {
          setSubject(null);
          setTopic(null);
        }
      })
      .catch(() => live && setSubjects([]));
    return () => {
      live = false;
    };
  }, [track.id, track.ready]);

  useEffect(() => {
    if (!subject) return setTopics([]);
    let live = true;
    api<SubjectDetail>(`subjects/${subject}`, { query: { track_id: track.id } })
      .then((s) => live && setTopics(s.topics.filter((t) => (t.mcq ?? t.questions) > 0)))
      .catch(() => live && setTopics([]));
    return () => {
      live = false;
    };
  }, [subject, track.id]);

  // Another track picked mid-practice: the old track's questions are put away (back to the setup).
  const shownTrack = useRef(track.id);
  useEffect(() => {
    if (shownTrack.current === track.id) return;
    shownTrack.current = track.id;
    setQs(null);
    setFinished(false);
  }, [track.id]);

  const start = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const list = await api<Question[]>("practice", {
        query: {
          track_id: track.id,
          subject_id: subTopic || topic ? null : subject,
          topic_id: subTopic ? null : topic,
          sub_topic_id: subTopic,
          count,
          type: "mcq",
        },
      });
      setQs(list.filter((q) => q.type === "mcq" && q.options.length > 0));
      setAt(0);
      setRes({});
      setFinished(false);
      setRound((r) => r + 1);
      requestAnimationFrame(() => top.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }, [track.id, subject, topic, subTopic, count]);

  useEffect(() => {
    // ?start=1: only once the saved track is known, so the set is not drawn from the fallback track
    if (autoStarted.current || params.get("start") !== "1" || !track.id || !track.ready) return;
    autoStarted.current = true;
    start();
  }, [params, track.id, track.ready, start]);

  const subjName = subjects.find((s) => s.id === subject);
  const topicName = topics.find((t) => t.id === topic)?.name;
  const scope = title || [subjName ? subjName.name_bn || subjName.name : track.name, topicName].filter(Boolean).join(" › ");
  const answered = Object.keys(res).length;
  const right = Object.values(res).filter(Boolean).length;
  const wrong = answered - right;
  const total = qs?.length ?? 0;
  const percent = total ? Math.round((right / total) * 100) : 0;
  const go = (i: number) => {
    setAt(i);
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const reset = () => {
    setQs(null);
    setFinished(false);
  };

  return (
    <>
      <PageHead icon="bolt" title="দ্রুত প্র্যাকটিস" sub="এলোমেলো প্রশ্নে নিজেকে যাচাই করুন। প্রতিটি উত্তরের সাথে সাথেই সঠিকটা আর ব্যাখ্যা দেখবেন।" />
      <PageBody>
        <div ref={top} className="mx-auto flex w-full max-w-[860px] scroll-mt-28 flex-col gap-4">
          {qs === null ? (
            // ───── setup ─────
            <>
              <div className="relative overflow-hidden rounded-2xl bg-deep p-6 text-white">
                <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-12 h-44 w-44 rounded-full bg-white/5" />
                <div className="relative flex items-center gap-4">
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <strong className="text-xl">{scope || "প্র্যাকটিস"}</strong>
                    <span className="text-sm leading-relaxed text-white/75">বিষয় আর টপিক বেছে নিন, কয়টি প্রশ্ন দেবেন ঠিক করুন। ভুলগুলো জমা থাকবে রিভিউর জন্য।</span>
                  </div>
                  <Icon name="bolt" size={52} className="shrink-0 text-[#FFC56B]" />
                </div>
              </div>

              <AppPromo />

              <div className="flex flex-col gap-5 rounded-xl border border-line bg-surface p-5">
                <ExamSelect />
                {!subTopic && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="flex flex-col gap-2">
                      <span className="text-sm font-bold">বিষয়</span>
                      <select
                        value={subject ?? ""}
                        onChange={(e) => {
                          setSubject(e.target.value ? Number(e.target.value) : null);
                          setTopic(null);
                        }}
                        className="h-12 rounded-xl border border-line bg-surface px-3 text-[15px] text-ink"
                      >
                        <option value="">সব বিষয় মিলিয়ে</option>
                        {subjects.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name_bn || s.name} ({bn(s.mcq)})
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="flex flex-col gap-2">
                      <span className="text-sm font-bold">টপিক</span>
                      <select
                        value={topic ?? ""}
                        onChange={(e) => setTopic(e.target.value ? Number(e.target.value) : null)}
                        disabled={!subject || !topics.length}
                        className="h-12 rounded-xl border border-line bg-surface px-3 text-[15px] text-ink disabled:opacity-50"
                      >
                        <option value="">{subject ? "পুরো বিষয়" : "আগে বিষয় বাছুন"}</option>
                        {topics.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name} ({bn(t.mcq ?? t.questions)})
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                )}
                <div className="flex flex-col gap-2">
                  <span className="text-sm font-bold">কয়টি প্রশ্ন?</span>
                  <div className="grid grid-cols-4 gap-2">
                    {COUNTS.map((n) => (
                      <button
                        key={n}
                        type="button"
                        aria-pressed={count === n}
                        onClick={() => setCount(n)}
                        className={`flex flex-col items-center rounded-2xl border py-3 transition ${
                          count === n ? "border-navy bg-navy text-surface shadow-card" : "border-line bg-surface hover:border-navy"
                        }`}
                      >
                        <strong className="font-display text-2xl leading-tight">{bn(n)}</strong>
                        <span className={`text-xs ${count === n ? "text-surface/80" : "text-muted"}`}>প্রশ্ন</span>
                      </button>
                    ))}
                  </div>
                  <span className="text-center text-sm text-muted">আনুমানিক সময়: {bn(Math.ceil(count * 0.6))} মিনিট</span>
                </div>
                {error && <ErrorBox text={error} />}
                <button type="button" onClick={start} disabled={busy || !track.id} className={`${btn.primary} h-13 text-[17px]`}>
                  <Icon name="play" size={18} />
                  {busy ? "প্রশ্ন আসছে…" : "শুরু করুন"}
                </button>
              </div>
            </>
          ) : total === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-line bg-surface px-6 py-12 text-center">
              <strong className="text-lg">এখানে এখনো প্র্যাকটিসের প্রশ্ন নেই</strong>
              <span className="text-[15px] text-muted">অন্য বিষয় বা টপিক বেছে আবার চেষ্টা করুন।</span>
              <button type="button" onClick={reset} className={btn.ghost}>
                অন্য বিষয় বাছুন
              </button>
            </div>
          ) : finished ? (
            // ───── score ─────
            <>
              <div className="relative overflow-hidden rounded-2xl bg-deep p-6 text-white">
                <div className="flex flex-col items-center gap-1 text-center">
                  <span className="text-sm text-white/70">{scope}</span>
                  <strong className="font-display text-5xl">{bn(percent)}%</strong>
                  <span className="text-[15px] text-white/85">
                    {percent >= 80 ? "দারুণ! এভাবেই চালিয়ে যান।" : percent >= 50 ? "ভালো হয়েছে, ভুলগুলো আরেকবার দেখে নিন।" : "আরও একটু পড়লেই হবে। ভুলগুলো রিভিউতে ফিরে আসবে।"}
                  </span>
                </div>
                <div className="mt-5 grid grid-cols-3 gap-2">
                  {(
                    [
                      ["সঠিক", right, "text-[#6EE7A8]"],
                      ["ভুল", wrong, "text-[#FF9AAA]"],
                      ["বাদ", total - answered, "text-white"],
                    ] as const
                  ).map(([t, v, c]) => (
                    <div key={t} className="flex flex-col items-center rounded-2xl bg-white/10 py-3">
                      <strong className={`font-display text-2xl ${c}`}>{bn(v)}</strong>
                      <span className="text-xs text-white/70">{t}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={start} disabled={busy} className={btn.primary}>
                  <Icon name="redo" size={17} />
                  {busy ? "প্রশ্ন আসছে…" : "আবার নতুন প্রশ্নে"}
                </button>
                <button type="button" onClick={reset} className={btn.ghost}>
                  অন্য বিষয় বাছুন
                </button>
                {wrong > 0 && (
                  <Link href="/mistakes" className={btn.outline}>
                    সব ভুল দেখুন
                  </Link>
                )}
              </div>
              <h2 className="mt-2 text-lg font-bold">সব প্রশ্ন ও উত্তর</h2>
              {qs.map((q, i) => (
                <div key={`r-${round}-${q.id}`} className="flex flex-col gap-1.5">
                  <span className={`self-start rounded-md px-2 py-0.5 text-xs font-semibold ${q.id in res ? (res[q.id] ? "bg-ok-soft text-ok" : "bg-brand-soft text-brand") : "bg-amber-soft text-amber"}`}>
                    {q.id in res ? (res[q.id] ? "সঠিক" : "ভুল") : "উত্তর দেননি"}
                  </span>
                  <QuestionCard q={q} no={i + 1} mode="read" />
                </div>
              ))}
            </>
          ) : (
            // ───── one question at a time ─────
            <>
              <div className="flex flex-col gap-2 rounded-xl border border-line bg-surface p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <strong className="truncate">{scope}</strong>
                  <span className="text-muted">
                    প্রশ্ন <strong className="text-ink">{bn(at + 1)}</strong>/{bn(total)}, সঠিক <strong className="text-ok">{bn(right)}</strong>, ভুল{" "}
                    <strong className="text-brand">{bn(wrong)}</strong>
                  </span>
                </div>
                <div className="flex gap-1" aria-hidden="true">
                  {qs.map((q, i) => (
                    <button
                      key={q.id}
                      type="button"
                      tabIndex={-1}
                      onClick={() => go(i)}
                      className={`h-2 flex-1 rounded-full transition ${
                        q.id in res ? (res[q.id] ? "bg-ok" : "bg-brand") : i === at ? "bg-navy" : "bg-bg"
                      }`}
                    />
                  ))}
                </div>
              </div>

              {qs.map((q, i) => (
                <div key={`p-${round}-${q.id}`} className={i === at ? "" : "hidden"}>
                  <QuestionCard q={q} no={i + 1} mode="practice" onAnswer={(r) => setRes((m) => ({ ...m, [q.id]: r }))} />
                </div>
              ))}

              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => go(at - 1)} disabled={at === 0} className={btn.ghost}>
                  <Icon name="chevLeft" size={18} stroke={2.4} />
                  আগের
                </button>
                {at + 1 < total ? (
                  <button type="button" onClick={() => go(at + 1)} className={`${btn.navy} ml-auto`}>
                    {qs[at].id in res ? "পরের প্রশ্ন" : "বাদ দিয়ে পরেরটি"}
                    <Icon name="chevRight" size={18} stroke={2.4} />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setFinished(true);
                      top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                    }}
                    className={`${btn.primary} ml-auto`}
                  >
                    ফলাফল দেখুন
                    <Icon name="arrow" size={18} stroke={2.4} />
                  </button>
                )}
              </div>
              {answered > 0 && at + 1 < total && (
                <button type="button" onClick={() => setFinished(true)} className="self-center text-sm font-semibold text-muted hover:text-navy">
                  এখনই শেষ করে ফলাফল দেখুন
                </button>
              )}
            </>
          )}
        </div>
      </PageBody>
    </>
  );
}
