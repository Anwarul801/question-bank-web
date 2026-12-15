"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { QuestionCard } from "@/components/question/QuestionCard";
import { Icon, type IconName } from "@/components/ui/Icon";
import { btn, Empty, ErrorBox, PageBody, PageHead, Skeleton } from "@/components/ui/kit";
import { bn } from "@/lib/bn";
import type { Progress } from "@/lib/progress";
import type { Question } from "@/lib/types";
import { MAX_IDS, questionsByIds } from "./fetch";
import { ListenBar, useListen } from "./Listen";
import { useProgress } from "./ProgressProvider";
import { StudyStats } from "./StudyStats";

export type IdsHelpers = { hide: (id: number) => void; hidden: Set<number> };

/**
 * A study page over a list of question ids taken from study progress (bookmarks, mistakes, the review queue):
 * the list is fixed when the page opens, so answering does not make cards jump away. Subject filter,
 * read / practice mode and শুনে পড়ুন.
 */
export function IdsStudy({
  icon,
  title,
  sub,
  pick,
  defaultMode = "read",
  modes = true,
  emptyTitle,
  emptySub,
  extra,
  top,
  onAnswer,
}: {
  icon: IconName;
  title: string;
  sub: string;
  pick: (p: Progress) => number[];
  defaultMode?: "read" | "practice";
  /** Show the read / practice switch. */
  modes?: boolean;
  emptyTitle: string;
  emptySub: string;
  /** More buttons on each card. */
  extra?: (q: Question, h: IdsHelpers) => React.ReactNode;
  /** Above the list (progress of a review round …). */
  top?: (list: Question[], h: IdsHelpers) => React.ReactNode;
  onAnswer?: (q: Question, right: boolean) => void;
}) {
  const { user } = useAuth();
  const { progress, ready, markSeen } = useProgress();
  const [ids, setIds] = useState<number[] | null>(null);
  const [qs, setQs] = useState<Question[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState(defaultMode);
  const [subject, setSubject] = useState<number | null>(null);
  const [hidden, setHidden] = useState<Set<number>>(() => new Set());
  const [score, setScore] = useState({ done: 0, right: 0 });
  const [run, setRun] = useState(0);
  const owner = useRef("");
  const pickRef = useRef(pick);
  useLayoutEffect(() => {
    pickRef.current = pick;
  });

  const live = ready ? pick(progress) : [];

  // Take the list once progress is in (again after sign-in / when the server copy arrives with more).
  useEffect(() => {
    if (!ready) return;
    const who = String(user?.id ?? "guest");
    const now = pickRef.current(progress);
    if (ids === null || owner.current !== who || (ids.length === 0 && now.length > 0)) {
      owner.current = who;
      setIds(now);
    }
  }, [ready, progress, user?.id, ids]);

  useEffect(() => {
    if (ids === null) return;
    let off = false;
    setQs(null);
    setError(null);
    setHidden(new Set());
    setScore({ done: 0, right: 0 });
    questionsByIds(ids)
      .then((r) => !off && setQs(r))
      .catch((e: Error) => !off && setError(e.message));
    return () => {
      off = true;
    };
  }, [ids, run]);

  const helpers: IdsHelpers = { hide: (id) => setHidden((h) => new Set(h).add(id)), hidden };
  const all = (qs ?? []).filter((q) => !hidden.has(q.id));
  const subjects = [...new Map(all.filter((q) => q.subject).map((q) => [q.subject!.id, q.subject!.name])).entries()];
  const shown = subject ? all.filter((q) => q.subject?.id === subject) : all;
  const added = ids === null ? 0 : live.filter((id) => !ids.includes(id)).length; // new since the page opened (removals are expected)

  const listen = useListen({ items: shown, onIndex: (i) => document.getElementById(`ic-${i}`)?.scrollIntoView({ behavior: "smooth", block: "start" }), onHeard: markSeen });

  return (
    <>
      <PageHead
        icon={icon}
        title={title}
        sub={sub}
        action={
          shown.length > 0 && (
            <button type="button" onClick={() => (listen.active ? listen.close() : listen.start(0))} className={listen.active ? btn.navy : btn.outline}>
              <Icon name={listen.active ? "stop" : "audioFull"} size={17} />
              {listen.active ? "শোনা বন্ধ" : "শুনে পড়ুন"}
            </button>
          )
        }
      />
      <PageBody
        aside={
          <aside className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-24 lg:w-[320px] lg:shrink-0 lg:self-start">
            <StudyStats compact />
            {!user && (
              <div className="flex flex-col gap-2 rounded-2xl bg-navy-soft p-4">
                <strong className="text-[15px]">অ্যাপ আর ওয়েবে একসাথে রাখুন</strong>
                <span className="text-sm leading-relaxed text-muted">এখন সব এই ব্রাউজারে জমা থাকছে। লগইন করলে বুকমার্ক, ভুল আর রিভিউ আপনার অ্যাকাউন্টে সেভ হবে।</span>
                <Link href="/login" className="flex h-11 items-center justify-center rounded-xl bg-navy font-semibold text-surface hover:text-surface">
                  লগইন করুন
                </Link>
              </div>
            )}
          </aside>
        }
      >
        {(subjects.length > 1 || modes) && all.length > 0 && (
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-surface p-3">
            {modes && (
              <div role="group" aria-label="মোড" className="flex gap-1 rounded-xl bg-bg p-1">
                {(["read", "practice"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={mode === m}
                    onClick={() => {
                      setMode(m);
                      setScore({ done: 0, right: 0 });
                    }}
                    className={`h-[38px] rounded-[9px] px-3.5 text-sm font-semibold ${mode === m ? "bg-surface text-navy shadow-card" : "text-muted"}`}
                  >
                    {m === "read" ? "উত্তরসহ পড়ুন" : "আবার উত্তর দিন"}
                  </button>
                ))}
              </div>
            )}
            {subjects.length > 1 && (
              <label className="flex min-w-0 items-center gap-2 text-sm">
                <span className="text-muted">বিষয়</span>
                <select
                  value={subject ?? ""}
                  onChange={(e) => setSubject(e.target.value ? Number(e.target.value) : null)}
                  className="h-[42px] min-w-0 rounded-xl border border-line bg-surface px-3 text-[15px] text-ink"
                >
                  <option value="">সব বিষয় ({bn(all.length)})</option>
                  {subjects.map(([id, name]) => (
                    <option key={id} value={id}>
                      {name} ({bn(all.filter((q) => q.subject?.id === id).length)})
                    </option>
                  ))}
                </select>
              </label>
            )}
            {mode === "practice" && score.done > 0 && (
              <strong className="ml-auto text-sm">
                উত্তর {bn(score.done)}টি · সঠিক <span className="text-ok">{bn(score.right)}</span>
              </strong>
            )}
          </div>
        )}

        {added > 0 && qs && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-bg px-3.5 py-2.5 text-sm">
            <span className="text-muted">এই পাতা খোলার পর আরও {bn(added)}টি প্রশ্ন যোগ হয়েছে।</span>
            <button type="button" onClick={() => setIds(pickRef.current(progress))} className="font-semibold text-navy">
              তালিকা হালনাগাদ করুন
            </button>
          </div>
        )}

        {qs && top?.(all, helpers)}

        {ids && ids.length > MAX_IDS && (
          <p className="text-sm text-muted">প্রথম {bn(MAX_IDS)}টি দেখানো হচ্ছে (মোট {bn(ids.length)}টি)।</p>
        )}

        {error && <ErrorBox text={error} onRetry={() => setRun(run + 1)} />}
        {!error && (!qs || ids === null) && <Skeleton rows={3} />}

        {qs && shown.length === 0 && !error && (
          <Empty
            title={emptyTitle}
            sub={emptySub}
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Link href="/questions" className={btn.navy}>
                  প্রশ্ন ব্যাংক
                </Link>
                <Link href="/practice" className={btn.ghost}>
                  প্র্যাকটিস করুন
                </Link>
              </div>
            }
          />
        )}

        {shown.map((q, i) => (
          <QuestionCard
            key={`${mode}-${run}-${q.id}`}
            q={q}
            no={i + 1}
            anchor={`ic-${i}`}
            mode={q.type === "mcq" ? mode : "read"}
            reading={listen.active && listen.cur === i}
            onAnswer={(right) => {
              setScore((s) => ({ done: s.done + 1, right: s.right + (right ? 1 : 0) }));
              onAnswer?.(q, right);
            }}
            extra={extra?.(q, helpers)}
          />
        ))}

        {listen.active && <div className="h-28" aria-hidden="true" />}
      </PageBody>
      <ListenBar listen={listen} items={shown} title={title} />
    </>
  );
}
