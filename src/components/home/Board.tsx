"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { fmtDate } from "@/components/exam/ExamCardView";
import { useTrack } from "@/components/track/TrackProvider";
import { bn } from "@/lib/bn";
import { useHome } from "./HomeData";

const num = (n: number) => bn(n.toLocaleString("en-IN"));

function Col({ title, children, more }: { title: string; children: React.ReactNode; more: [string, string] }) {
  return (
    <div className="flex min-w-0 flex-col gap-4 border-line px-6 py-7 max-lg:border-t max-lg:first:border-t-0 lg:border-l lg:first:border-l-0">
      <h3 className="text-xl font-bold">{title}</h3>
      <div className="flex-1">{children}</div>
      <Link href={more[1]} className="self-start font-semibold text-navy underline decoration-line underline-offset-4 hover:decoration-current">
        {more[0]}
      </Link>
    </div>
  );
}

/** Notice board: everything on it comes from the data by itself (web/home → board). */
export function Board() {
  const { home } = useHome();
  const { picked } = useTrack();
  const [now, setNow] = useState<number | null>(null); // the page is prerendered: days are counted in the browser
  useEffect(() => {
    const id = requestAnimationFrame(() => setNow(Date.now()));
    return () => cancelAnimationFrame(id);
  }, []);
  const b = home?.board;
  const exams = b?.exams?.filter((e) => now === null || new Date(e.exam_at).getTime() > now) ?? [];
  const cols = [b?.new, exams.length, b?.top?.length, b?.hard?.length].filter(Boolean).length;
  if (!b || !cols) return null;
  const days = (iso: string) => (now === null ? null : Math.max(0, Math.ceil((new Date(iso).getTime() - now) / 86400000)));
  const track = picked?.path[picked.path.length - 1];

  return (
    <section className="reveal container-x pt-20">
      <h2 className="mb-6 text-3xl font-bold md:text-[40px]">নোটিশ বোর্ড{track ? `: ${track}` : ""}</h2>
      <div className="grid rounded-2xl border border-line bg-surface lg:auto-cols-fr lg:grid-flow-col">
        {b.new && (
          <Col title="এই সপ্তাহে নতুন" more={["নতুন প্রশ্ন পড়ুন", "/questions"]}>
            <ul className="flex flex-col gap-3">
              {(
                [
                  [b.new.questions, "প্রশ্ন"],
                  [b.new.papers, "প্রশ্নপত্র"],
                  [b.new.circulars, "সার্কুলার"],
                ] as const
              )
                .filter(([n]) => n > 0)
                .map(([n, label]) => (
                  <li key={label} className="flex items-baseline gap-2.5">
                    <strong className="font-display text-[34px] leading-none text-brand">{num(n)}</strong>
                    <span className="text-muted">{label}</span>
                  </li>
                ))}
            </ul>
          </Col>
        )}
        {exams.length > 0 && (
          <Col title="সামনের পরীক্ষা" more={["সব সার্কুলার", "/circulars"]}>
            <ul className="flex flex-col gap-3.5">
              {exams.map((e) => (
                <li key={e.slug}>
                  <Link href={`/prep?circular=${encodeURIComponent(e.slug)}`} className="flex items-start gap-3.5">
                    <span className="flex w-14 shrink-0 flex-col items-center rounded-md bg-navy-soft py-1.5 text-navy">
                      <strong className="font-display text-xl leading-tight">{days(e.exam_at) === null ? "–" : num(days(e.exam_at)!)}</strong>
                      <span className="text-xs">দিন বাকি</span>
                    </span>
                    <span className="min-w-0">
                      <span className="line-clamp-2 font-semibold leading-snug">{e.title}</span>
                      <span className="text-sm text-muted">{fmtDate(e.exam_at, false)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Col>
        )}
        {!!b.top?.length && (
          <Col title="সপ্তাহের সেরা" more={["আপনিও পরীক্ষা দিন", "/exams"]}>
            <ol className="flex flex-col gap-2.5">
              {b.top.map((t, i) => (
                <li key={i} className="flex items-baseline gap-3">
                  <strong className={`w-5 font-display text-lg ${i === 0 ? "text-brand" : "text-muted"}`}>{bn(i + 1)}</strong>
                  <span className="min-w-0 flex-1 truncate font-semibold">{t.name}</span>
                  <span className="shrink-0 text-sm text-muted">{num(t.correct)}টা ঠিক</span>
                </li>
              ))}
            </ol>
          </Col>
        )}
        {!!b.hard?.length && (
          <Col title="যেখানে সবাই ভুল করছে" more={["দুর্বল টপিক দেখুন", "/tools/weak"]}>
            <ul className="flex flex-col gap-3.5">
              {b.hard.map((t, i) => (
                <li key={t.id}>
                  <Link href={`/questions?subject_id=${t.subject_id}&topic_id=${t.id}`} className="flex flex-col gap-1.5">
                    <span className="flex justify-between gap-3">
                      <span className="min-w-0 truncate font-semibold">{t.name}</span>
                      <span className="shrink-0 text-sm text-muted">{bn(t.wrong_percent)}% ভুল</span>
                    </span>
                    <span aria-hidden="true" className="block h-2 overflow-hidden rounded-full bg-brand-soft">
                      <span className="grow block h-full rounded-full bg-brand" style={{ width: `${t.wrong_percent}%`, "--d": `${i * 0.12}s` } as React.CSSProperties} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Col>
        )}
      </div>
    </section>
  );
}
