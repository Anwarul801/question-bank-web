"use client";

import { useActiveTrack } from "@/components/track/TrackProvider";
import { Empty, ErrorBox, ExamSelect, PageBody, PageHead, Skeleton } from "@/components/ui/kit";
import { bn } from "@/lib/bn";
import { Hero, RowLink, SectionTitle, subjectName, useTrackSubjects } from "./shared";

/** Subjects of the track; each opens its flashcard deck. */
export function FlashcardsView() {
  const track = useActiveTrack();
  const { subjects, error, retry } = useTrackSubjects(track.id);
  return (
    <>
      <PageHead icon="cards" title="ফ্ল্যাশকার্ড" sub="লিখিত উত্তরের মূল পয়েন্ট কার্ডে কার্ডে মুখস্থ করুন।" />
      <PageBody>
        <div className="mx-auto flex w-full max-w-[900px] flex-col gap-4">
          <Hero
            title="কার্ডে কার্ডে মুখস্থ"
            icon="cards"
            sub={'সামনে প্রশ্ন, উল্টালে মূল পয়েন্ট। "জানি" চাপলে কার্ড পরে আসবে, "আবার দেখব" চাপলে একটু পরেই আবার আসবে।'}
          />
          <div className="rounded-[20px] border border-line bg-surface p-4.5">
            <ExamSelect />
          </div>
          <SectionTitle>বিষয় বেছে নিন</SectionTitle>
          {error && <ErrorBox text={error} onRetry={retry} />}
          {!error && !subjects && <Skeleton rows={3} />}
          {subjects && subjects.length === 0 && <Empty title="এই ট্র্যাকে এখনও বিষয় নেই।" sub="উপরে অন্য পরীক্ষা বেছে নিন।" />}
          {subjects && subjects.length > 0 && (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {subjects.map((s) => (
                <RowLink
                  key={s.id}
                  href={`/tools/flashcards/${s.id}?name=${encodeURIComponent(subjectName(s))}`}
                  icon="cards"
                  title={subjectName(s)}
                  sub={s.written + s.viva > 0 ? `${bn(s.written + s.viva)}টি লিখিত ও মৌখিক প্রশ্ন` : "লিখিত প্রশ্ন শীঘ্রই আসছে"}
                />
              ))}
            </div>
          )}
        </div>
      </PageBody>
    </>
  );
}
