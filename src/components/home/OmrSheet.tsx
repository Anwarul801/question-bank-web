"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { bn } from "@/lib/bn";
import { lessMotion, useInView } from "@/lib/use-in-view";

const KEYS = ["ক", "খ", "গ", "ঘ"];

/** Sample questions of our own (not from the bank): [question, options, index of the right one]. */
const QS: [string, string[], number][] = [
  ["বাংলাদেশের জাতীয় ফুল কোনটি?", ["গোলাপ", "শাপলা", "পদ্ম", "জবা"], 1],
  ["একটি IPv4 ঠিকানা কত বিটের?", ["৮", "১৬", "৩২", "৬৪"], 2],
  ["২৫-এর ২০% কত?", ["৫", "৪", "৬", "৮"], 0],
  ["“Abundant” শব্দের সমার্থক কোনটি?", ["Scarce", "Rare", "Empty", "Plentiful"], 3],
  ["“নীলদর্পণ” নাটকের রচয়িতা কে?", ["মীর মশাররফ হোসেন", "দীনবন্ধু মিত্র", "গিরিশচন্দ্র ঘোষ", "মাইকেল মধুসূদন দত্ত"], 1],
];
/** What the sheet marks when it plays by itself: one wrong, to show negative marking. */
const DEMO = [1, 2, 2, 3, 1];
const EMPTY = QS.map(() => null as number | null);

/** The hero: an OMR answer sheet that is filled in and marked by itself, until the visitor takes the pen. */
export function OmrSheet() {
  const [ref, inView] = useInView<HTMLDivElement>(0.3);
  const [auto, setAuto] = useState(true);
  const [answers, setAnswers] = useState(EMPTY);
  const [cur, setCur] = useState(0);
  const [marked, setMarked] = useState(false);

  useEffect(() => {
    if (!auto || !inView || lessMotion()) return;
    const t = setTimeout(
      () => {
        if (marked) {
          setAnswers(EMPTY);
          setCur(0);
          setMarked(false);
        } else if (answers.every((a) => a !== null)) setMarked(true);
        else {
          setAnswers((a) => a.map((v, i) => (i === cur ? DEMO[i] : v)));
          setCur((c) => Math.min(c + 1, QS.length - 1));
        }
      },
      marked ? 6000 : answers.every((a) => a !== null) ? 900 : 1700,
    );
    return () => clearTimeout(t);
  }, [auto, inView, answers, cur, marked]);

  const take = () => {
    setAuto(false);
    setAnswers(EMPTY);
    setCur(0);
    setMarked(false);
  };
  const mark = (row: number, opt: number) => {
    if (!auto && marked) return;
    const next = (auto ? EMPTY : answers).map((v, i) => (i === row ? opt : v));
    setAuto(false);
    setMarked(next.every((a) => a !== null));
    setAnswers(next);
    const open = next.findIndex((a) => a === null);
    setCur(open < 0 ? row : open);
  };

  const right = answers.filter((a, i) => a === QS[i][2]).length;
  const wrong = answers.filter((a) => a !== null).length - right;
  const [q, opts] = QS[cur];

  return (
    <div ref={ref} className="relative w-full max-w-[470px] rounded-md border border-print-line bg-paper text-ink shadow-[0_30px_60px_-20px_rgba(11,27,51,.35)] lg:-rotate-[1.4deg]">
      {/* timing marks, as on the real form */}
      <div aria-hidden="true" className="absolute inset-y-5 left-2 flex flex-col justify-between">
        {Array.from({ length: 16 }, (_, i) => (
          <span key={i} className="block h-[5px] w-3 bg-ink" />
        ))}
      </div>

      <div className="pl-8 pr-4 sm:pl-9 sm:pr-5">
        <div className="flex items-end justify-between gap-3 border-b-2 border-print pb-2 pt-4 text-print">
          <strong className="font-display text-xl leading-tight">উত্তরপত্র</strong>
          <button type="button" onClick={take} className="min-h-10 rounded text-sm font-semibold underline underline-offset-4">
            {auto ? "নিজে দাগান" : "আবার শুরু করুন"}
          </button>
        </div>

        <div className="flex min-h-[148px] flex-col justify-center py-3 sm:min-h-[132px]" aria-live={auto ? "off" : "polite"}>
          {marked ? (
            <div className="rise flex flex-col gap-1.5">
              <span className="flex items-baseline gap-2">
                <strong className="font-display text-[40px] leading-none text-print">{bn((right - wrong * 0.25).toString())}</strong>
                <span className="text-muted">পেয়েছেন {bn(QS.length)}-এর মধ্যে</span>
              </span>
              <span className="text-[15px] leading-relaxed text-muted">
                {bn(right)}টা ঠিক{wrong > 0 ? `, ${bn(wrong)}টা ভুল। ভুলের জন্য কাটা গেছে ${bn((wrong * 0.25).toString())}।` : "। কোনো নম্বর কাটা যায়নি।"}
              </span>
              <Link href="/exams" className="self-start font-bold text-navy underline underline-offset-4">
                পুরো মডেল টেস্ট দিন
              </Link>
            </div>
          ) : (
            <div key={cur} className="rise flex flex-col gap-2">
              <p className="text-lg font-semibold leading-snug">
                {bn(cur + 1)}. {q}
              </p>
              <p className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-[15px] leading-relaxed text-muted">
                {opts.map((o, i) => (
                  <span key={o}>
                    {KEYS[i]}) {o}
                  </span>
                ))}
              </p>
            </div>
          )}
        </div>

        <div className="border-t border-print-line pb-4 pt-1">
          {QS.map(([text, options, ok], row) => {
            const a = answers[row];
            const good = a === ok;
            return (
              <div key={text} role="radiogroup" aria-label={`${bn(row + 1)}. ${text}`} className={`flex items-center gap-1 rounded px-1 transition-colors sm:gap-2 ${!marked && row === cur ? "bg-print/8" : ""}`}>
                <span className="w-6 text-right font-display text-base font-bold text-print">{bn(row + 1)}</span>
                {options.map((o, i) => (
                  <button
                    key={o}
                    type="button"
                    role="radio"
                    aria-checked={a === i}
                    aria-label={`${KEYS[i]}) ${o}`}
                    disabled={!auto && marked}
                    onClick={() => mark(row, i)}
                    className="group flex h-11 flex-1 items-center justify-center"
                  >
                    <span
                      className={`relative flex h-[30px] w-[30px] items-center justify-center rounded-full border-[1.5px] text-sm leading-none transition ${
                        marked && !good && i === ok ? "border-ok bg-ok-soft text-ok" : "border-print text-print group-enabled:group-hover:bg-print/12"
                      }`}
                    >
                      {KEYS[i]}
                      {a === i && (
                        <svg aria-hidden="true" viewBox="0 0 30 30" className="absolute -inset-[2px] text-pen">
                          <clipPath id={`b${row}${i}`}>
                            <circle cx="15" cy="15" r="13.4" />
                          </clipPath>
                          <path className="ink" clipPath={`url(#b${row}${i})`} pathLength={1} d="M3 9 L25 3 L4 14 L28 8 L3 20 L28 14 L5 26 L28 20 L12 29 L27 25" fill="none" stroke="currentColor" strokeWidth="5.4" strokeLinejoin="round" />
                        </svg>
                      )}
                    </span>
                  </button>
                ))}
                <span className="flex h-7 w-8 items-center justify-center">
                  {marked && a !== null && (
                    <svg viewBox="0 0 28 28" width="28" height="28" fill="none" strokeWidth="3" strokeLinecap="round" role="img" aria-label={good ? "ঠিক" : "ভুল"} className={good ? "text-ok" : "text-print"} stroke="currentColor">
                      <path className="ink" style={{ animationDelay: `${row * 0.16}s` }} pathLength={1} d={good ? "M4 15 L11 23 L25 5" : "M6 6 L22 23 M22 5 L6 23"} />
                    </svg>
                  )}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
