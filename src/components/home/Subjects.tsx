"use client";

import Link from "next/link";
import { tone } from "@/components/ui/Icon";
import { Skeleton } from "@/components/ui/kit";
import { useTrack } from "@/components/track/TrackProvider";
import { bn } from "@/lib/bn";
import { useHome } from "./HomeData";

/** "Operating System" → "OS", "বাংলা" → "বা" */
const short = (name: string) => {
  const words = name.replace(/[^\p{L}\p{M}\s]/gu, " ").split(/\s+/).filter(Boolean);
  if (!/^[a-z]/i.test(name)) return [...new Intl.Segmenter("bn").segment(words[0] ?? "")][0]?.segment ?? "";
  return (words.length > 1 ? words[0][0] + words[1][0] : name.slice(0, 2)).toUpperCase();
};

export function Subjects() {
  const { picked } = useTrack();
  const { home, loading } = useHome();
  const current = picked?.path[picked.path.length - 1];
  if (!loading && !home?.subjects.length) return null;

  return (
    <section className="container-x pt-26">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="mb-2 text-3xl font-bold md:text-[40px]">বিষয়ভিত্তিক প্রস্তুতি</h2>
          <p className="text-[17px] text-muted">
            {current ? `${current}: বিষয়, টপিক আর সাব-টপিক ধরে প্রশ্ন।` : "বিষয় → টপিক → সাব-টপিক ধরে বিগত প্রশ্ন আর অনুশীলন।"}
          </p>
        </div>
        <Link href="/questions" className="flex h-11 items-center rounded-xl border border-line bg-surface px-4.5 font-semibold">
          সব বিষয় দেখুন
        </Link>
      </div>
      {!home ? (
        <Skeleton rows={3} />
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(270px,1fr))] gap-3.5">
          {home.subjects.map((s, i) => (
            <Link key={s.id} href={`/questions?subject_id=${s.id}`} className="flex items-center gap-3.5 rounded-[18px] border border-line bg-surface p-4.5 transition hover:border-navy/40">
              <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] text-sm font-bold ${tone(i)}`}>{short(s.name)}</span>
              <span className="flex min-w-0 flex-col gap-0.5">
                <strong className="text-base text-ink">{s.name}</strong>
                <span className="text-[13px] font-semibold text-navy">{bn(s.questions.toLocaleString("en-IN"))}টি প্রশ্ন</span>
                {s.topics.length > 0 && <span className="text-[13px] leading-normal text-muted">{s.topics.join(", ")}</span>}
              </span>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
