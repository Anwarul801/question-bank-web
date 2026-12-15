"use client";

import Link from "next/link";
import { tone } from "@/components/ui/Icon";
import { useTrack } from "@/components/track/TrackProvider";
import { profileFor } from "@/data/profiles";

// TODO: GET tracks/{id} → subjects for the chosen track.



export function Subjects() {
  const { picked } = useTrack();
  const current = picked?.path[picked.path.length - 1];
  const subjects = profileFor(picked?.root.name).subjects;

  return (
    <section className="container-x pt-26">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="mb-2 text-3xl font-bold md:text-[40px]">বিষয়ভিত্তিক প্রস্তুতি</h2>
          <p className="text-[17px] text-muted">
            {current ? `${current}-এর সিলেবাস অনুযায়ী বিষয়, টপিক আর সাব-টপিক।` : "বিষয় → টপিক → সাব-টপিক ধরে বিগত প্রশ্ন আর অনুশীলন।"}
          </p>
        </div>
        <Link href="/questions" className="flex h-11 items-center rounded-xl border border-line bg-surface px-4.5 font-semibold">
          সব বিষয় দেখুন
        </Link>
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(270px,1fr))] gap-3.5">
        {subjects.map(([ab, name, topics], i) => (
          <Link key={name} href="/questions" className="flex items-center gap-3.5 rounded-[18px] border border-line bg-surface p-4.5 transition hover:border-navy/40">
            <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] text-sm font-bold ${tone(i)}`}>{ab}</span>
            <span className="flex min-w-0 flex-col gap-0.5">
              <strong className="text-base text-ink">{name}</strong>
              <span className="text-[13px] leading-normal text-muted">{topics}</span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
