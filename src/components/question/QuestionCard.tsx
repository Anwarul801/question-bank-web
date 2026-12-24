"use client";

import Link from "next/link";
import { useState } from "react";
import { Bubble, Mark } from "@/components/omr/Sheet";
import { useProgress } from "@/components/study/ProgressProvider";
import { CommentsPanel, ReportPanel } from "@/components/study/QuestionExtras";
import { Html } from "@/components/ui/kit";
import { Icon } from "@/components/ui/Icon";
import { bn } from "@/lib/bn";
import { useSaved } from "@/lib/saved";
import type { Question } from "@/lib/types";

const DIFF: Record<string, string> = { easy: "সহজ", medium: "মাঝারি", hard: "কঠিন" };

const pill = "flex h-10 items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold transition";

/**
 * One question. mode "read": the right option is shown green.
 * mode "practice": the learner picks an option, then sees right / wrong and the explanation; the answer is
 * saved to study progress (mistakes, review queue, streak, topic progress) unless `record` is false.
 * Under it: explanation, পড়া হয়েছে, bookmark, ভুল জানান and the comment thread.
 */
export function QuestionCard({
  q,
  no,
  mode = "read",
  onAnswer,
  record = true,
  reading = false,
  anchor,
  extra,
  main = false,
  explain = main,
}: {
  q: Question;
  no: number;
  mode?: "read" | "practice";
  onAnswer?: (right: boolean) => void;
  /** Save practice answers to study progress (default yes). */
  record?: boolean;
  /** Being read aloud now (শুনে পড়ুন). */
  reading?: boolean;
  /** id of the card element (scroll target). */
  anchor?: string;
  /** More buttons for the action row (e.g. "ভুলের তালিকা থেকে সরান"). */
  extra?: React.ReactNode;
  /** The question is the page itself: its text is the h1 and there is no "প্রশ্ন ১". */
  main?: boolean;
  /** Explanation open from the start (public pages: it is part of the page's text). */
  explain?: boolean;
}) {
  const Title = main ? "h1" : "h3";
  // null: not answered, "": answer shown without answering (not counted), key: the learner's pick
  const [picked, setPicked] = useState<string | null>(null);
  const [showExp, setShowExp] = useState(explain);
  const { has, toggle } = useSaved();
  const { progress, answer, toggleDone } = useProgress();
  const saved = has(q.id);
  const done = progress.done.includes(q.id);
  const reveal = mode === "read" || picked !== null;
  const isMcq = q.type === "mcq" && q.options.length > 0;
  const [open, setOpen] = useState(false); // written / viva answer
  const [panel, setPanel] = useState<"report" | "comments" | null>(null);

  const pick = (key: string) => {
    if (mode !== "practice" || picked !== null) return;
    const right = key === q.correct;
    setPicked(key);
    if (q.explanation) setShowExp(true);
    if (record) answer(q, right);
    onAnswer?.(right);
  };

  const peek = () => {
    setPicked("");
    setShowExp(true);
  };

  return (
    <article
      id={anchor}
      className={`flex scroll-mt-28 flex-col gap-3.5 rounded-xl border bg-surface p-5 transition md:p-6 ${
        reading ? "border-navy shadow-card ring-2 ring-navy/15" : "border-line"
      }`}
    >
      <div className="flex flex-wrap items-center gap-2 text-[13px]">
        {!main && <span className="font-bold text-navy">প্রশ্ন {bn(no)}</span>}
        {reading && (
          <span className="flex items-center gap-1 rounded-md bg-navy px-2 py-0.5 font-semibold text-surface">
            <Icon name="audioFull" size={13} />
            শোনা হচ্ছে
          </span>
        )}
        {done && (
          <span className="flex items-center gap-1 rounded-md bg-ok-soft px-2 py-0.5 font-semibold text-ok">
            <Icon name="check" size={12} stroke={3} />
            পড়া হয়েছে
          </span>
        )}
        {q.subject && <span className="rounded-md bg-navy-soft px-2 py-0.5 text-navy">{q.subject.name}</span>}
        {q.topic && <span className="rounded-md bg-bg px-2 py-0.5 text-muted">{q.topic.name}</span>}
        {q.difficulty && <span className="rounded-md bg-amber-soft px-2 py-0.5 text-amber">{DIFF[q.difficulty] ?? q.difficulty}</span>}
        {q.marks ? <span className="rounded-md bg-bg px-2 py-0.5 text-muted">{bn(q.marks)} নম্বর</span> : null}
        {q.is_cancelled && <span className="rounded-md bg-brand-soft px-2 py-0.5 text-brand">প্রশ্নটি বাতিল</span>}
        {q.is_time_sensitive && <span className="rounded-md bg-amber-soft px-2 py-0.5 text-amber">তথ্য পরিবর্তন হতে পারে</span>}
      </div>

      <Title className="text-lg font-semibold leading-relaxed">
        <Html html={q.text} />
      </Title>
      {q.image && (
        // eslint-disable-next-line @next/next/no-img-element -- image from the API host
        <img src={q.image} alt="" className="max-h-80 max-w-full rounded-lg" />
      )}

      {isMcq && (
        <div className="flex flex-col gap-2">
          {q.options.map((o) => {
            const right = reveal && o.key === q.correct;
            const wrong = !!picked && picked === o.key && o.key !== q.correct;
            return (
              <button
                key={o.key}
                type="button"
                onClick={() => pick(o.key)}
                disabled={mode === "read" || picked !== null}
                className={`flex min-h-[50px] w-full items-center gap-3 rounded-lg border px-3.5 py-2 text-left text-base disabled:cursor-default ${
                  right ? "border-ok bg-ok-soft" : wrong ? "border-brand bg-brand-soft" : "border-line bg-surface enabled:hover:border-navy"
                }`}
              >
                <Bubble label={o.key} state={wrong ? "wrong" : right ? (picked === o.key ? "right" : "key") : "empty"} />
                <Html html={o.text} className="min-w-0 flex-1" />
                {(right || wrong) && <Mark good={right} size={20} />}
              </button>
            );
          })}
        </div>
      )}

      {mode === "practice" && !!picked && (
        <p role="status" className={`text-[15px] font-semibold ${picked === q.correct ? "text-ok" : "text-brand"}`}>
          {picked === q.correct ? "সঠিক উত্তর দিয়েছেন।" : `হয়নি। সঠিক উত্তর: ${q.correct}`}
        </p>
      )}

      {!!q.asked_in?.length && (
        <p className="text-[13px] leading-relaxed text-muted">এসেছে: {q.asked_in.map((a) => a.label).join(", ")}</p>
      )}

      {isMcq && q.explanation && reveal && showExp && (
        <div className="rounded-lg bg-amber-soft px-4 py-3 text-[15px] leading-relaxed">
          <strong className="text-amber">ব্যাখ্যা: </strong>
          <Html html={q.explanation} />
        </div>
      )}

      {!isMcq && open && (
        <div className="rounded-lg bg-ok-soft px-4 py-3 text-[15px] leading-relaxed">
          <strong className="mb-1 block text-ok">{q.type === "viva" ? "যেভাবে বলবেন:" : "উত্তর:"}</strong>
          {q.answer || q.explanation ? <Html html={q.answer || q.explanation} /> : <span className="text-muted">এই প্রশ্নের উত্তর এখনো যোগ হয়নি।</span>}
        </div>
      )}

      <div className="flex flex-wrap gap-2 border-t border-line pt-3">
        {isMcq && mode === "practice" && picked === null && (
          <button type="button" onClick={peek} className={`${pill} border-line hover:border-navy`}>
            <Icon name="eye" size={15} />
            উত্তর দেখুন
          </button>
        )}
        {isMcq && q.explanation && reveal && (
          <button
            type="button"
            aria-expanded={showExp}
            onClick={() => setShowExp(!showExp)}
            className={`${pill} border-line hover:border-navy`}
          >
            {showExp ? "ব্যাখ্যা লুকান" : "ব্যাখ্যা দেখুন"}
          </button>
        )}
        {!isMcq && (
          <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={`${pill} border-line hover:border-navy`}>
            {open ? "উত্তর লুকান" : "উত্তর দেখুন"}
          </button>
        )}
        <button
          type="button"
          aria-pressed={done}
          onClick={() => toggleDone(q)}
          className={`${pill} ${done ? "border-ok bg-ok-soft text-ok" : "border-line hover:border-ok"}`}
        >
          <Icon name="check" size={15} stroke={done ? 3 : 2} />
          পড়া হয়েছে
        </button>
        <button
          type="button"
          aria-pressed={saved}
          onClick={() => toggle(q)}
          className={`${pill} ${saved ? "border-navy bg-navy-soft text-navy" : "border-line hover:border-navy"}`}
        >
          <Icon name="bookmark" size={15} />
          {saved ? "সেভ করা" : "সেভ করুন"}
        </button>
        <button
          type="button"
          aria-expanded={panel === "report"}
          onClick={() => setPanel(panel === "report" ? null : "report")}
          className={`${pill} ${panel === "report" ? "border-amber bg-amber-soft text-amber" : "border-line hover:border-amber"}`}
        >
          <Icon name="flag" size={15} />
          ভুল জানান
        </button>
        <button
          type="button"
          aria-expanded={panel === "comments"}
          onClick={() => setPanel(panel === "comments" ? null : "comments")}
          className={`${pill} ${panel === "comments" ? "border-navy bg-navy-soft text-navy" : "border-line hover:border-navy"}`}
        >
          <Icon name="chat" size={15} />
          মন্তব্য{q.comments_count ? ` (${bn(q.comments_count)})` : ""}
        </button>
        {extra}
        {q.slug && (
          <Link href={`/questions/${q.slug}`} className="flex h-10 items-center rounded-full px-3 text-sm font-semibold text-navy">
            আলাদা পেজে খুলুন
          </Link>
        )}
      </div>

      {panel === "report" && <ReportPanel id={q.id} onClose={() => setPanel(null)} />}
      {panel === "comments" && <CommentsPanel id={q.id} />}
    </article>
  );
}
