"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { examMeta, fmtDate } from "@/components/exam/ExamCardView";
import { Skeleton } from "@/components/ui/kit";
import { bn } from "@/lib/bn";
import type { ExamCard } from "@/lib/types";
import { useHome } from "./HomeData";

/** Short label in the square badge: "BB", "BPSC", else the first letters. */
const badge = (p: { name: string; short_name: string | null }) => {
  const s = p.short_name || p.name.replace(/[^\p{L}\p{M}\s]/gu, "").split(/\s+/).map((w) => [...w][0]).join("");
  return [...s].slice(0, 5).join("");
};

export function PapersLive() {
  const { home, loading } = useHome();
  if (!home && !loading) return null;

  return (
    <section className="reveal container-x flex flex-wrap gap-5 pt-26">
      <div className="min-w-0 flex-[1_1_560px] rounded-2xl border border-line bg-surface p-7.5">
        <div className="mb-2.5 flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-[28px] font-bold">প্রতিষ্ঠানভিত্তিক বিগত প্রশ্ন</h2>
          <Link href="/past-exams" className="font-semibold text-navy">
            সব দেখুন →
          </Link>
        </div>
        <p className="mb-3.5 text-[15px] text-muted">আসল পরীক্ষার প্রশ্নপত্র, চাইলে পরীক্ষা হিসেবে দিন।</p>
        {!home ? (
          <Skeleton rows={3} />
        ) : home.papers.length === 0 ? (
          <p className="border-t border-line py-6 text-muted">এই বিভাগের প্রশ্নপত্র এখনো যোগ হয়নি।</p>
        ) : (
          <div className="flex flex-col">
            {home.papers.map((p) => (
              <Link key={p.id} href={`/past-exams?institution_id=${p.id}`} className="flex items-center gap-3.5 border-t border-line py-3.5">
                <span className="flex h-11 min-w-11 shrink-0 items-center justify-center rounded-xl bg-navy-soft px-1.5 text-[13px] font-bold text-navy">{badge(p)}</span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <strong className="text-base">{p.name}</strong>
                  <span className="text-sm text-muted">{[`${bn(p.past_exams)}টি প্রশ্নপত্র`, p.posts.join(", ")].filter(Boolean).join(", ")}</span>
                </span>
                <span aria-hidden="true" className="text-xl text-navy">
                  →
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-5">
        {!home ? <Skeleton rows={1} /> : home.live_exam ? <LiveCard key={home.live_exam.id} e={home.live_exam} /> : <NoLive />}

        <div className="flex flex-col gap-2.5 rounded-2xl border border-line bg-surface p-6">
          <div className="flex items-center justify-between">
            <strong className="text-lg">চলমান সার্কুলার</strong>
            <Link href="/circulars" className="text-sm font-semibold text-navy">
              সব →
            </Link>
          </div>
          {!home && <Skeleton rows={1} />}
          {home?.circulars.length === 0 && <p className="border-t border-line pt-3 text-sm text-muted">এখন আবেদন চলছে এমন কোনো সার্কুলার নেই।</p>}
          {home?.circulars.map((c) => (
            <div key={c.id} className="flex items-center justify-between gap-2.5 border-t border-line pt-2.5">
              <span className="flex min-w-0 flex-col gap-0.5">
                <strong className="text-[15px]">{c.title}</strong>
                <span className="text-[13px] text-muted">
                  আবেদনের শেষ: {fmtDate(c.apply_end, false)}
                  {c.institution ? `, ${c.institution}` : ""}
                </span>
                {c.source_url && (
                  <a href={c.source_url} target="_blank" rel="noopener nofollow" className="self-start text-[13px] font-semibold text-navy">
                    অফিসিয়াল উৎস ↗
                  </a>
                )}
              </span>
              <Link href={`/circulars/${c.slug}`} className="flex h-10 shrink-0 items-center rounded-lg border border-navy px-3.5 font-semibold text-navy">
                বিস্তারিত
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function NoLive() {
  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-brand-soft p-7">
      <strong className="font-display text-2xl leading-snug">এখন কোনো লাইভ পরীক্ষা নির্ধারিত নেই</strong>
      <span className="text-sm text-muted">এর মধ্যে মডেল টেস্ট দিয়ে নিজেকে যাচাই করুন।</span>
      <Link href="/exams" className="flex h-12 items-center justify-center rounded-xl bg-red font-bold text-white hover:text-white">
        মডেল টেস্ট দিন
      </Link>
    </div>
  );
}

function LiveCard({ e }: { e: ExamCard }) {
  const [now, setNow] = useState<number | null>(null); // set in the browser: the page itself is prerendered
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const t = setInterval(tick, 20000);
    return () => clearInterval(t);
  }, []);
  const at = (iso: string | null) => (iso ? new Date(iso).getTime() : 0);
  if (now !== null && e.ends_at && now > at(e.ends_at)) return <NoLive />;

  const running = now !== null && now >= at(e.starts_at);
  const min = now === null ? null : Math.max(0, Math.ceil((at(e.starts_at) - now) / 60000));
  const parts: [string, number | null][] = [
    ["দিন", min === null ? null : Math.floor(min / 1440)],
    ["ঘণ্টা", min === null ? null : Math.floor((min % 1440) / 60)],
    ["মিনিট", min === null ? null : min % 60],
  ];
  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-brand-soft p-7">
      <span className="flex items-center gap-1.5 self-start rounded-full bg-surface px-3 py-1 text-[13px] font-bold text-brand">
        <span className="h-2 w-2 rounded-full bg-brand" />
        {running ? "লাইভ পরীক্ষা চলছে" : "আসন্ন লাইভ পরীক্ষা"}
      </span>
      <strong className="font-display text-2xl leading-snug">{e.title}</strong>
      <span className="text-sm text-muted">
        {fmtDate(e.starts_at)}, {examMeta(e)}
      </span>
      {!running && (
        <div className="flex gap-2" role="timer" aria-label="শুরু হতে বাকি">
          {parts.map(([u, n]) => (
            <div key={u} className="flex-1 rounded-xl bg-surface py-2.5 text-center">
              <strong className="block font-display text-[26px]">{n === null ? "–" : bn(String(n).padStart(2, "0"))}</strong>
              <span className="text-xs text-muted">{u}</span>
            </div>
          ))}
        </div>
      )}
      <Link href={`/exams/${e.id}`} className="flex h-12 items-center justify-center rounded-xl bg-red font-bold text-white hover:text-white">
        {running ? "পরীক্ষা দিন" : e.registration_required ? "রেজিস্টার করুন" : "বিস্তারিত দেখুন"}
      </Link>
    </div>
  );
}
