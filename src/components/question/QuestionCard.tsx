"use client";

import Link from "next/link";
import { useState } from "react";
import { Html } from "@/components/ui/kit";
import { Icon } from "@/components/ui/Icon";
import { bn } from "@/lib/bn";
import { useSaved } from "@/lib/saved";
import type { Question } from "@/lib/types";

const DIFF: Record<string, string> = { easy: "সহজ", medium: "মাঝারি", hard: "কঠিন" };

/**
 * One question. mode "read": the right option is shown green.
 * mode "practice": the learner picks an option, then sees right / wrong and the explanation.
 */
export function QuestionCard({
  q,
  no,
  mode = "read",
  onAnswer,
}: {
  q: Question;
  no: number;
  mode?: "read" | "practice";
  onAnswer?: (right: boolean) => void;
}) {
  const [picked, setPicked] = useState<string | null>(null);
  const [showExp, setShowExp] = useState(false);
  const { has, toggle } = useSaved();
  const saved = has(q.id);
  const reveal = mode === "read" || picked !== null;
  const isMcq = q.type === "mcq" && q.options.length > 0;
  const [open, setOpen] = useState(false); // written / viva answer

  const pick = (key: string) => {
    if (mode !== "practice" || picked) return;
    setPicked(key);
    onAnswer?.(key === q.correct);
  };

  return (
    <article className="flex flex-col gap-3.5 rounded-[20px] border border-line bg-surface p-5 md:p-6">
      <div className="flex flex-wrap items-center gap-2 text-[13px]">
        <span className="font-bold text-navy">প্রশ্ন {bn(no)}</span>
        {q.subject && <span className="rounded-md bg-navy-soft px-2 py-0.5 text-navy">{q.subject.name}</span>}
        {q.topic && <span className="rounded-md bg-bg px-2 py-0.5 text-muted">{q.topic.name}</span>}
        {q.difficulty && <span className="rounded-md bg-amber-soft px-2 py-0.5 text-amber">{DIFF[q.difficulty] ?? q.difficulty}</span>}
        {q.marks ? <span className="rounded-md bg-bg px-2 py-0.5 text-muted">{bn(q.marks)} নম্বর</span> : null}
        {q.is_cancelled && <span className="rounded-md bg-brand-soft px-2 py-0.5 text-brand">প্রশ্নটি বাতিল</span>}
        {q.is_time_sensitive && <span className="rounded-md bg-amber-soft px-2 py-0.5 text-amber">তথ্য পরিবর্তন হতে পারে</span>}
      </div>

      <h3 className="text-lg font-semibold leading-relaxed">
        <Html html={q.text} />
      </h3>
      {q.image && (
        // eslint-disable-next-line @next/next/no-img-element -- image from the API host
        <img src={q.image} alt="" className="max-h-80 max-w-full rounded-lg" />
      )}

      {isMcq && (
        <div className="flex flex-col gap-2">
          {q.options.map((o) => {
            const right = reveal && o.key === q.correct;
            const wrong = picked === o.key && o.key !== q.correct;
            return (
              <button
                key={o.key}
                type="button"
                onClick={() => pick(o.key)}
                disabled={mode === "read" || !!picked}
                className={`flex min-h-[50px] w-full items-center gap-3 rounded-[14px] border px-3.5 py-2 text-left text-base disabled:cursor-default ${
                  right ? "border-ok bg-ok-soft" : wrong ? "border-brand bg-brand-soft" : "border-line bg-surface enabled:hover:border-navy"
                }`}
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] text-sm font-bold ${
                    right ? "bg-ok text-white" : wrong ? "bg-brand text-white" : "bg-navy-soft text-navy"
                  }`}
                >
                  {right ? <Icon name="check" size={16} stroke={3} /> : o.key}
                </span>
                <Html html={o.text} className="min-w-0 flex-1" />
              </button>
            );
          })}
        </div>
      )}

      {mode === "practice" && picked && (
        <p role="status" className={`text-[15px] font-semibold ${picked === q.correct ? "text-ok" : "text-brand"}`}>
          {picked === q.correct ? "সঠিক উত্তর দিয়েছেন।" : `হয়নি। সঠিক উত্তর: ${q.correct}`}
        </p>
      )}

      {!!q.asked_in?.length && (
        <p className="text-[13px] leading-relaxed text-muted">এসেছে: {q.asked_in.map((a) => a.label).join(", ")}</p>
      )}

      {isMcq && q.explanation && reveal && showExp && (
        <div className="rounded-[14px] bg-amber-soft px-4 py-3 text-[15px] leading-relaxed">
          <strong className="text-amber">ব্যাখ্যা: </strong>
          <Html html={q.explanation} />
        </div>
      )}

      {!isMcq && open && (
        <div className="rounded-[14px] bg-ok-soft px-4 py-3 text-[15px] leading-relaxed">
          <strong className="mb-1 block text-ok">{q.type === "viva" ? "যেভাবে বলবেন:" : "উত্তর:"}</strong>
          <Html html={q.answer || q.explanation} />
        </div>
      )}

      <div className="flex flex-wrap gap-2 border-t border-line pt-3">
        {isMcq && q.explanation && (
          <button
            type="button"
            aria-expanded={showExp}
            onClick={() => setShowExp(!showExp)}
            disabled={!reveal}
            className="h-10 rounded-full border border-line px-3.5 text-sm font-semibold disabled:opacity-50"
          >
            {showExp ? "ব্যাখ্যা লুকান" : "ব্যাখ্যা দেখুন"}
          </button>
        )}
        {!isMcq && (
          <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="h-10 rounded-full border border-line px-3.5 text-sm font-semibold">
            {open ? "উত্তর লুকান" : "উত্তর দেখুন"}
          </button>
        )}
        <button
          type="button"
          aria-pressed={saved}
          onClick={() => toggle(q)}
          className={`flex h-10 items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold ${saved ? "border-navy bg-navy-soft text-navy" : "border-line"}`}
        >
          <Icon name="bookmark" size={15} />
          {saved ? "সেভ করা" : "সেভ করুন"}
        </button>
        {q.slug && (
          <Link href={`/questions/${q.slug}`} className="flex h-10 items-center rounded-full px-3 text-sm font-semibold text-navy">
            আলাদা পেজে খুলুন
          </Link>
        )}
      </div>
    </article>
  );
}
