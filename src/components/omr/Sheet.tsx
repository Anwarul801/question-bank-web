"use client";

import { useId } from "react";
import { bn } from "@/lib/bn";

// The OMR form, shared by the tests, the hall-answer sheet and the results: red print, blue ballpoint.

export type BubbleState = "empty" | "ink" | "right" | "wrong" | "key";

const RING: Record<BubbleState, string> = {
  empty: "border-print text-print",
  ink: "border-pen text-pen",
  right: "border-ok text-ok",
  wrong: "border-print text-print",
  key: "border-ok bg-ok-soft text-ok", // the right answer, not marked by the learner
};
const FILL: Partial<Record<BubbleState, string>> = { ink: "text-pen", right: "text-ok", wrong: "text-print" };

/** One circle of the form. Filled ones are scribbled in with the pen. */
export function Bubble({ label, state = "empty", size = 32 }: { label: string; state?: BubbleState; size?: number }) {
  const id = useId();
  const fill = FILL[state];
  return (
    <span className={`relative flex shrink-0 items-center justify-center rounded-full border-[1.5px] font-semibold leading-none ${RING[state]}`} style={{ width: size, height: size, fontSize: size * 0.46 }}>
      {label}
      {fill && (
        <svg aria-hidden="true" viewBox="0 0 30 30" className={`absolute -inset-[2px] ${fill}`}>
          <clipPath id={id}>
            <circle cx="15" cy="15" r="13.4" />
          </clipPath>
          <path className="ink" clipPath={`url(#${id})`} pathLength={1} d="M3 9 L25 3 L4 14 L28 8 L3 20 L28 14 L5 26 L28 20 L12 29 L27 25" fill="none" stroke="currentColor" strokeWidth="5.4" strokeLinejoin="round" />
        </svg>
      )}
    </span>
  );
}

/** The examiner's tick or cross. */
export function Mark({ good, size = 24 }: { good: boolean; size?: number }) {
  return (
    <svg viewBox="0 0 28 28" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" role="img" aria-label={good ? "ঠিক" : "ভুল"} className={`shrink-0 ${good ? "text-ok" : "text-print"}`}>
      <path className="ink" pathLength={1} d={good ? "M4 15 L11 23 L25 5" : "M6 6 L22 23 M22 5 L6 23"} />
    </svg>
  );
}

export type SheetRow = { id: number; no: number | string; options: string[]; picked?: string | null; correct?: string | null };

/**
 * An answer sheet: one row a question. `marked` shows right / wrong. `onPick` makes the circles work;
 * `onRow` makes the numbers jump to the question.
 */
export function AnswerSheet({
  title = "উত্তরপত্র",
  note,
  rows,
  labels,
  current,
  marked,
  onPick,
  onRow,
  className = "",
  columns = "",
}: {
  title?: string;
  note?: React.ReactNode;
  rows: SheetRow[];
  /** Letter shown for an option by its place. */
  labels: string[];
  current?: number;
  marked?: boolean;
  onPick?: (row: SheetRow, key: string) => void;
  onRow?: (index: number) => void;
  className?: string;
  columns?: string;
}) {
  const state = (r: SheetRow, k: string): BubbleState => {
    const mine = r.picked === k;
    if (!marked) return mine ? "ink" : "empty";
    if (mine) return k === r.correct ? "right" : "wrong";
    return k === r.correct ? "key" : "empty";
  };
  return (
    <section aria-label={title} className={`relative flex min-h-0 flex-col rounded-md border border-print-line bg-paper pl-7 ${className}`}>
      <span aria-hidden="true" className="timing-y absolute inset-y-4 left-2 w-2.5" />
      <div className="mr-3 flex items-end justify-between gap-3 border-b-2 border-print pb-1.5 pt-3 text-print">
        <strong className="font-display text-lg leading-tight">{title}</strong>
        <span className="text-sm">{note}</span>
      </div>
      <ol className={`min-h-0 flex-1 overflow-y-auto py-1.5 pr-3 ${columns}`}>
        {rows.map((r, i) => (
          <li key={r.id} className={`flex break-inside-avoid items-center gap-1 rounded-sm ${i === current ? "bg-print/10" : ""}`}>
            {onRow ? (
              <button type="button" onClick={() => onRow(i)} aria-current={i === current ? "true" : undefined} aria-label={`প্রশ্ন ${bn(r.no)}${r.picked ? ", উত্তর দেওয়া" : ""}`} className="h-10 w-9 shrink-0 text-right font-display font-bold tabular-nums text-print">
                {bn(r.no)}
              </button>
            ) : (
              <span className="w-9 shrink-0 text-right font-display font-bold tabular-nums text-print">{bn(r.no)}</span>
            )}
            <span className="flex flex-1 justify-evenly">
              {r.options.map((k, j) =>
                onPick ? (
                  <button key={k} type="button" aria-pressed={r.picked === k} aria-label={`প্রশ্ন ${bn(r.no)}, উত্তর ${labels[j] ?? k}`} onClick={() => onPick(r, k)} className="flex h-10 min-w-9 items-center justify-center">
                    <Bubble label={labels[j] ?? k} state={state(r, k)} size={27} />
                  </button>
                ) : (
                  <span key={k} className="flex h-10 min-w-9 items-center justify-center">
                    <Bubble label={labels[j] ?? k} state={state(r, k)} size={27} />
                  </span>
                ),
              )}
            </span>
            {marked && <span className="flex w-6 justify-center">{r.picked && <Mark good={r.picked === r.correct} size={18} />}</span>}
          </li>
        ))}
      </ol>
    </section>
  );
}
