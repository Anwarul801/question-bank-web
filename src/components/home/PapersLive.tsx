"use client";

import Link from "next/link";
import { useTrack } from "@/components/track/TrackProvider";
import { profileFor } from "@/data/profiles";

// TODO: replace with GET institutions / GET home (live_exams, circulars) when wired up.
const COUNTDOWN: [string, string][] = [
  ["০২", "দিন"],
  ["১৪", "ঘণ্টা"],
  ["৩৬", "মিনিট"],
];

export function PapersLive() {
  const { picked } = useTrack();
  const p = profileFor(picked?.root.name);

  return (
    <section className="container-x flex flex-wrap gap-5 pt-26">
      <div className="min-w-0 flex-[1_1_560px] rounded-3xl border border-line bg-surface p-7.5">
        <div className="mb-2.5 flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-[28px] font-bold">প্রতিষ্ঠানভিত্তিক বিগত প্রশ্ন</h2>
          <Link href="/past-exams" className="font-semibold text-navy">
            সব দেখুন →
          </Link>
        </div>
        <p className="mb-3.5 text-[15px] text-muted">পুরো প্রশ্নপত্র সমাধানসহ, চাইলে পরীক্ষা হিসেবে দিন।</p>
        <div className="flex flex-col">
          {p.papers.map(([ab, org, posts]) => (
            <Link key={org} href="/past-exams" className="flex items-center gap-3.5 border-t border-line py-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-navy-soft text-[13px] font-bold text-navy">{ab}</span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <strong className="text-base">{org}</strong>
                <span className="text-sm text-muted">{posts}</span>
              </span>
              <span aria-hidden="true" className="text-xl text-navy">
                →
              </span>
            </Link>
          ))}
        </div>
      </div>

      <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-5">
        <div className="flex flex-col gap-3 rounded-3xl bg-brand-soft p-7">
          <span className="flex items-center gap-1.5 self-start rounded-full bg-surface px-3 py-1 text-[13px] font-bold text-brand">
            <span className="h-2 w-2 rounded-full bg-brand" />
            আসন্ন লাইভ পরীক্ষা
          </span>
          <strong className="font-display text-2xl leading-snug">{p.live.title}</strong>
          <span className="text-sm text-muted">{p.live.meta} · মেরিট লিস্টসহ</span>
          <div className="flex gap-2" aria-label="শুরু হতে বাকি ২ দিন ১৪ ঘণ্টা ৩৬ মিনিট">
            {COUNTDOWN.map(([n, u]) => (
              <div key={u} className="flex-1 rounded-xl bg-surface py-2.5 text-center">
                <strong className="block font-display text-[26px]">{n}</strong>
                <span className="text-xs text-muted">{u}</span>
              </div>
            ))}
          </div>
          <Link href="/live-exams" className="flex h-12 items-center justify-center rounded-xl bg-red font-bold text-white hover:text-white">
            রেজিস্টার করুন
          </Link>
        </div>

        <div className="flex flex-col gap-2.5 rounded-3xl border border-line bg-surface p-6">
          <div className="flex items-center justify-between">
            <strong className="text-lg">নতুন সার্কুলার</strong>
            <Link href="/circulars" className="text-sm font-semibold text-navy">
              সব →
            </Link>
          </div>
          {p.circulars.map(([title, due, tag]) => (
            <div key={title} className="flex items-center justify-between gap-2.5 border-t border-line pt-2.5">
              <span className="flex min-w-0 flex-col gap-0.5">
                <strong className="text-[15px]">{title}</strong>
                <span className="text-[13px] text-muted">
                  আবেদনের শেষ: {due} · {tag}
                </span>
              </span>
              <Link href="/login" className="flex h-10 shrink-0 items-center rounded-[10px] border border-navy px-3.5 font-semibold text-navy">
                ফলো
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
