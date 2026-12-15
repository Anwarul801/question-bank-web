"use client";

import { useEffect, useState } from "react";
import { useActiveTrack } from "@/components/track/TrackProvider";
import { btn, Empty, ErrorBox, ExamSelect, FilterAside, FilterBlock, PageBody, PageHead, Skeleton } from "@/components/ui/kit";
import { Icon } from "@/components/ui/Icon";
import { bn } from "@/lib/bn";
import { apiPage } from "@/lib/client";
import type { PastExamCard } from "@/lib/types";
import { RowLink, TelegramCard } from "./shared";

/** After a real exam: pick its paper to see every answer, mark your own and get a likely score. */
export function DiscussionListView() {
  const track = useActiveTrack();
  const [list, setList] = useState<{ key: string; items: PastExamCard[]; page: number; last: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [more, setMore] = useState(false);
  const [tick, setTick] = useState(0);
  const key = `${track.id}:${tick}`;

  useEffect(() => {
    let live = true;
    apiPage<PastExamCard>("past-exams", { query: { track_id: track.id, sort: "latest", page: 1 } })
      .then((r) => live && setList({ key, items: r.data, page: 1, last: r.meta?.last_page ?? 1 }))
      .catch((e: Error) => live && setError(e.message));
    return () => {
      live = false;
    };
  }, [track.id, key]);

  const loadMore = async () => {
    if (!list) return;
    setMore(true);
    try {
      const r = await apiPage<PastExamCard>("past-exams", { query: { track_id: track.id, sort: "latest", page: list.page + 1 } });
      setList({ ...list, items: [...list.items, ...r.data], page: list.page + 1, last: r.meta?.last_page ?? list.page + 1 });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setMore(false);
    }
  };

  const current = list?.key === key ? list : null;

  return (
    <>
      <PageHead icon="chat" title="পরীক্ষার পর সমাধান" sub="প্রশ্নপত্রের সব উত্তর ও ব্যাখ্যা, নিজের দাগানো উত্তরে সম্ভাব্য নম্বর আর আলোচনা।" />
      <PageBody
        aside={
          <FilterAside>
            <ExamSelect />
            <FilterBlock title="কীভাবে কাজ করে">
              <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-sm leading-relaxed text-muted">
                <li>যে পরীক্ষা দিয়েছেন তার প্রশ্নপত্র বেছে নিন</li>
                <li>সব প্রশ্নের সঠিক উত্তর আর ব্যাখ্যা দেখুন</li>
                <li>হলে যা দাগিয়েছেন বসিয়ে সম্ভাব্য নম্বর জানুন</li>
              </ol>
            </FilterBlock>
          </FilterAside>
        }
      >
        <div className="flex items-start gap-3 rounded-[20px] bg-navy-soft p-4.5 text-navy">
          <Icon name="chat" size={22} className="mt-0.5 shrink-0" />
          <p className="text-[15px] leading-relaxed">পরীক্ষা দিয়ে এসেছেন? প্রশ্নপত্রটি বেছে নিন: সব উত্তর ও ব্যাখ্যা দেখবেন, নিজের দাগানো উত্তর বসিয়ে সম্ভাব্য নম্বরও জানবেন।</p>
        </div>
        {error && (
          <ErrorBox
            text={error}
            onRetry={() => {
              setError(null);
              setTick((t) => t + 1);
            }}
          />
        )}
        {!error && !current && <Skeleton rows={4} />}
        {current && current.items.length === 0 && <Empty title="এখনও কোনো প্রশ্নপত্র যোগ হয়নি।" sub="উপরে অন্য পরীক্ষা বেছে দেখুন।" />}
        {current && current.items.length > 0 && (
          <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
            {current.items.map((e) => (
              <RowLink
                key={e.id}
                href={`/discussion/${e.id}`}
                icon="chat"
                title={e.title}
                sub={[e.institution?.short_name || e.institution?.name, e.year ? bn(e.year) : null, `${bn(e.questions_count ?? 0)} প্রশ্ন`].filter(Boolean).join(" · ")}
              />
            ))}
          </div>
        )}
        {current && current.page < current.last && (
          <button type="button" onClick={loadMore} disabled={more} className={`${btn.ghost} self-center`}>
            {more ? "লোড হচ্ছে…" : "আরও দেখুন"}
          </button>
        )}
        <div className="mt-2">
          <TelegramCard />
        </div>
      </PageBody>
    </>
  );
}
