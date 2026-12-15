"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SectionBar } from "@/components/study/syllabus";
import { useActiveTrack } from "@/components/track/TrackProvider";
import { Icon } from "@/components/ui/Icon";
import { Empty, ErrorBox, ExamSelect, FilterAside, FilterBlock, PageBody, PageHead, Skeleton } from "@/components/ui/kit";
import { bn } from "@/lib/bn";
import { api } from "@/lib/client";
import type { SyllabusPosts } from "@/lib/types";

const href = (track: number | string, title: string, post?: string) => {
  const q = new URLSearchParams({ title });
  if (post) q.set("post", post);
  return `/syllabus/${track}?${q}`;
};

/**
 * সিলেবাস ও প্রশ্ন বিশ্লেষণ for the chosen track (app MySyllabusScreen): its official syllabi, all its papers
 * together, then each post its papers were for, each with how the questions split by section.
 */
export function SyllabusHomeView() {
  const track = useActiveTrack();
  const [data, setData] = useState<SyllabusPosts | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [run, setRun] = useState(0);

  useEffect(() => {
    if (!track.id) return;
    let off = false;
    setData(null);
    setError(null);
    api<SyllabusPosts>(`syllabus/${track.id}/posts`)
      .then((d) => !off && setData(d))
      .catch((e: Error) => !off && setError(e.message));
    return () => {
      off = true;
    };
  }, [track.id, run]);

  return (
    <>
      <PageHead
        icon="chart"
        title="সিলেবাস ও প্রশ্ন বিশ্লেষণ"
        sub={`${track.name}: বিগত প্রশ্নে কোন অংশ থেকে কত শতাংশ এসেছে, কোন বিষয়-টপিক কতটা গুরুত্বপূর্ণ।`}
      />
      <PageBody
        aside={
          <FilterAside label="পরীক্ষা">
            <ExamSelect />
            <FilterBlock title="আরও দেখুন">
              <Link href={href("all", "সব বিষয়")} className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-[15px] hover:bg-bg">
                <Icon name="layers" size={18} className="text-navy" />
                <span className="min-w-0 flex-1">সব বিষয়: পূর্ণাঙ্গ সিলেবাস</span>
                <Icon name="chevRight" size={16} className="text-muted" />
              </Link>
              <Link href="/past-exams" className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-[15px] hover:bg-bg">
                <Icon name="file" size={18} className="text-navy" />
                <span className="min-w-0 flex-1">বিগত প্রশ্নপত্র</span>
                <Icon name="chevRight" size={16} className="text-muted" />
              </Link>
            </FilterBlock>
          </FilterAside>
        }
      >
        <p className="text-[15px] leading-relaxed text-muted">
          পদ বেছে নিন: তার বিগত প্রশ্নে কোন অংশ থেকে কত শতাংশ এসেছে, প্রতিটি বিষয়-টপিক-সাবটপিক কতটা গুরুত্বপূর্ণ, আর সেখান থেকেই MCQ, লিখিত ও টেস্ট।
        </p>

        {error && <ErrorBox text={error} onRetry={() => setRun(run + 1)} />}
        {!data && !error && <Skeleton rows={3} />}

        {data && (
          <>
            {data.officials.length > 0 && (
              <section className="flex flex-col gap-3">
                <h2 className="text-lg font-bold">অফিসিয়াল সিলেবাস</h2>
                {data.officials.map((o) => (
                  <Link
                    key={o.track_id}
                    href={href(o.track_id, o.name ?? data.name)}
                    className="group flex flex-col gap-3 rounded-[20px] border border-line bg-surface p-5 text-ink transition hover:border-navy hover:text-ink"
                  >
                    <span className="flex items-center gap-2">
                      <strong className="min-w-0 flex-1 text-[16px]">{o.name ?? data.name}</strong>
                      <span className="inline-flex items-center gap-1 rounded-full bg-ok-soft px-2.5 py-0.5 text-xs font-semibold text-ok">
                        <Icon name="shield" size={13} />
                        {bn(o.total)} নম্বর
                      </span>
                      <Icon name="chevRight" size={18} className="text-muted transition group-hover:translate-x-0.5" />
                    </span>
                    <SectionBar byIndex sections={o.parts.map((p) => ({ label: p.title, percent: p.percent }))} />
                    <span className="text-[13px] text-muted">নম্বর বণ্টন ও বিষয়ভিত্তিক সিলেবাস</span>
                  </Link>
                ))}
              </section>
            )}

            {data.all.papers > 0 && (
              <Link
                href={href(data.id, data.name)}
                className="group relative flex flex-col gap-3 overflow-hidden rounded-[22px] bg-deep p-6 text-white hover:text-white"
              >
                <span aria-hidden="true" className="pointer-events-none absolute -right-12 -top-14 h-44 w-44 rounded-full bg-white/5" />
                <span className="relative flex items-center gap-2">
                  <Icon name="open" size={20} />
                  <strong className="min-w-0 flex-1 text-lg">এই ট্র্যাকের সব পরীক্ষা একসাথে</strong>
                  <Icon name="arrow" size={20} className="transition group-hover:translate-x-1" />
                </span>
                <span className="relative text-sm text-white/75">{bn(data.all.papers)}টি প্রশ্নপত্রের ভিত্তিতে</span>
                <div className="relative">
                  <SectionBar light sections={data.all.sections} />
                </div>
              </Link>
            )}

            {data.posts.length > 0 && (
              <section className="flex flex-col gap-3">
                <h2 className="flex items-center justify-between text-lg font-bold">
                  পদভিত্তিক বিশ্লেষণ <span className="text-sm font-normal text-muted">{bn(data.posts.length)}টি পদ</span>
                </h2>
                <div className="grid gap-3 xl:grid-cols-2">
                  {data.posts.map((p) => (
                    <Link
                      key={p.key}
                      href={href(data.id, p.name, p.key)}
                      className="group flex flex-col gap-3 rounded-[20px] border border-line bg-surface p-5 text-ink transition hover:border-navy hover:text-ink"
                    >
                      <span className="flex items-start gap-2">
                        <strong className="min-w-0 flex-1 text-[15.5px] leading-snug">{p.name}</strong>
                        <Icon name="chevRight" size={18} className="mt-0.5 text-muted transition group-hover:translate-x-0.5" />
                      </span>
                      {p.institutions.length > 0 && (
                        <span className="flex flex-wrap gap-1.5">
                          {p.institutions.map((i) => (
                            <span key={i} className="rounded-md bg-bg px-2 py-0.5 text-xs text-muted">
                              {i}
                            </span>
                          ))}
                        </span>
                      )}
                      <SectionBar sections={p.sections} />
                      <span className="text-[13px] text-muted">{bn(p.papers)}টি প্রশ্নপত্রের ভিত্তিতে</span>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {data.posts.length === 0 && data.officials.length === 0 && (
              <Empty
                title="এই ট্র্যাকের বিগত প্রশ্নপত্র এখনো যোগ হয়নি"
                sub="প্রশ্নপত্র যোগ হলে কোন বিষয়-টপিক থেকে কত প্রশ্ন আসে তা এখানে দেখাবে। ততক্ষণ পূর্ণাঙ্গ সিলেবাস দেখুন।"
                action={
                  <Link href={href("all", "সব বিষয়")} className="inline-flex h-11 items-center rounded-xl bg-navy px-4.5 font-semibold text-surface hover:text-surface">
                    পূর্ণাঙ্গ সিলেবাস
                  </Link>
                }
              />
            )}
          </>
        )}
      </PageBody>
    </>
  );
}
