"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { ExamCardView } from "@/components/exam/ExamCardView";
import { gradeLocally, TestRunner } from "@/components/exam/TestRunner";
import { useActiveTrack } from "@/components/track/TrackProvider";
import { AppPromo } from "@/components/ui/AppPromo";
import { Icon } from "@/components/ui/Icon";
import { btn, Chip, Empty, ErrorBox, ExamSelect, FilterAside, FilterBlock, LoginNote, PageBody, PageHead, Skeleton } from "@/components/ui/kit";
import { bn } from "@/lib/bn";
import { TabFromUrl } from "@/lib/url-sync";
import { api, apiPage } from "@/lib/client";
import type { ExamCard, Question, TrackDetail } from "@/lib/types";

const COUNTS = [10, 25, 50];

export function ModelTestsView() {
  const track = useActiveTrack();
  const { user } = useAuth();
  const [tab, setTab] = useState(0); // 0 full, 1 by subject, 2 custom
  const [list, setList] = useState<ExamCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // custom test
  const [subjects, setSubjects] = useState<TrackDetail["subjects"]>([]);
  const [chosen, setChosen] = useState<number[]>([]);
  const [count, setCount] = useState(25);
  const [neg, setNeg] = useState(true);
  const [paper, setPaper] = useState<Question[] | null>(null);
  const [making, setMaking] = useState(false);
  const [run, setRun] = useState(0);

  const req = useRef(0); // only the newest answer counts (quick tab changes)
  const load = useCallback(async () => {
    const n = ++req.current;
    if (tab === 2) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiPage<ExamCard>("exams", { query: { mode: tab === 0 ? "model_test" : "practice", track_id: track.id, per_page: 50 } });
      if (n === req.current) setList(res.data);
    } catch (e) {
      if (n === req.current) setError((e as Error).message);
    } finally {
      if (n === req.current) setLoading(false);
    }
  }, [tab, track.id]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!track.id) return;
    let live = true;
    setChosen([]);
    api<TrackDetail>(`tracks/${track.id}`)
      .then((t) => live && setSubjects(t.subjects.filter((s) => s.mcq > 0)))
      .catch(() => live && setSubjects([]));
    return () => {
      live = false;
    };
  }, [track.id]);

  const make = async () => {
    setMaking(true);
    setError(null);
    try {
      const ids = chosen.length ? chosen : [null];
      const per = Math.ceil(count / ids.length);
      const parts = await Promise.all(
        ids.map((sid) =>
          api<Question[]>("practice", { query: sid ? { subject_id: sid, count: Math.min(per, 50), type: "mcq" } : { track_id: track.id, count, type: "mcq" } }),
        ),
      );
      const qs = parts.flat().filter((q) => q.options.length).slice(0, count);
      if (!qs.length) throw new Error("এই বিষয়গুলোতে এখনো যথেষ্ট প্রশ্ন নেই।");
      setPaper(qs);
      setRun((r) => r + 1);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setMaking(false);
    }
  };

  const subjName = (id: number) => {
    const s = subjects.find((x) => x.id === id);
    return s ? s.name_bn || s.name : "";
  };
  const summary = `${chosen.length ? chosen.map(subjName).join(", ") : "সব বিষয়"}, ${bn(count)}টি প্রশ্ন, ${bn(Math.round(count * 0.6))} মিনিট, নেগেটিভ ${neg ? "০.২৫" : "নেই"}`;

  if (paper) {
    return (
      <div className="container-x max-w-[900px] pb-18 pt-7">
        <TestRunner
          key={run}
          title="নিজের বানানো টেস্ট"
          questions={paper.map((q) => ({ ...q, selected: null }))}
          seconds={Math.round(count * 0.6) * 60}
          onSubmit={async (a) => gradeLocally(paper, a, neg ? 0.25 : 0)}
          onAgain={make}
          againLabel="নতুন প্রশ্নে আবার দিন"
          afterResult={
            <button type="button" onClick={() => setPaper(null)} className={`${btn.ghost} self-start`}>
              টেস্ট বানানোর পাতায় ফিরুন
            </button>
          }
        />
      </div>
    );
  }

  return (
    <>
      <TabFromUrl n={3} onTab={setTab} />
      <PageHead
        icon="clock"
        title="মডেল টেস্ট"
        sub={`${track.name} এর আসল পরীক্ষার মতো সময় ধরে টেস্ট, শেষে রেজাল্ট আর ভুলের ব্যাখ্যা।`}
        action={
          <Link href="/routine" className={btn.outline}>
            <Icon name="calendar" size={16} />
            রুটিন দেখুন
          </Link>
        }
        tabs={["পূর্ণাঙ্গ", "বিষয়ভিত্তিক", "নিজে বানান"]}
        tab={tab}
        onTab={setTab}
      />
      <PageBody
        aside={
          <FilterAside>
            <ExamSelect />
            <FilterBlock title="নিয়ম">
              <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm leading-relaxed text-muted">
                <li>প্রতিটি সঠিক উত্তরে ১ নম্বর</li>
                <li>প্রতিটি ভুলে টেস্টে দেওয়া নেগেটিভ নম্বর কাটা যাবে</li>
                <li>সময় শেষ হলে নিজে থেকে জমা হয়ে যাবে</li>
              </ul>
            </FilterBlock>
            {!user && <LoginNote />}
          </FilterAside>
        }
      >
        <AppPromo kind="exam" />
        {error && <ErrorBox text={error} onRetry={tab === 2 ? undefined : load} />}

        {tab < 2 && (
          <>
            {loading && <Skeleton rows={3} />}
            {!loading && !error && list.length === 0 && (
              <Empty title="এখনো কোনো টেস্ট নেই" sub="শীঘ্রই এই পরীক্ষার টেস্ট যোগ হবে। ততক্ষণ নিজের মতো টেস্ট বানিয়ে দিন।" action={<button type="button" onClick={() => setTab(2)} className={btn.navy}>নিজে বানান</button>} />
            )}
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {list.map((e) => (
                <ExamCardView key={e.id} e={e} />
              ))}
            </div>
          </>
        )}

        {tab === 2 && (
          <div className="flex flex-col gap-5 rounded-xl border border-line bg-surface p-6">
            <h2 className="text-2xl font-bold">নিজের মতো টেস্ট বানান</h2>
            <FilterBlock title="বিষয় (একাধিক বাছাই করা যায়)" first>
              <div className="flex flex-wrap gap-1.5">
                {subjects.map((s) => (
                  <Chip key={s.id} on={chosen.includes(s.id)} onClick={() => setChosen(chosen.includes(s.id) ? chosen.filter((x) => x !== s.id) : [...chosen, s.id])}>
                    {s.name_bn || s.name}
                  </Chip>
                ))}
                {!subjects.length && <span className="text-sm text-muted">বিষয় লোড হচ্ছে…</span>}
              </div>
            </FilterBlock>
            <FilterBlock title="প্রশ্নের সংখ্যা">
              <div className="flex flex-wrap gap-1.5">
                {COUNTS.map((c) => (
                  <Chip key={c} on={c === count} onClick={() => setCount(c)}>
                    {bn(c)}টি
                  </Chip>
                ))}
              </div>
            </FilterBlock>
            <FilterBlock title="নেগেটিভ মার্কিং (প্রতি ভুলে ০.২৫)">
              <div className="flex gap-1.5">
                <Chip on={neg} onClick={() => setNeg(true)}>
                  চালু
                </Chip>
                <Chip on={!neg} onClick={() => setNeg(false)}>
                  বন্ধ
                </Chip>
              </div>
            </FilterBlock>
            <div className="flex flex-wrap items-center gap-3 border-t border-line pt-4">
              <span className="flex-1 text-sm text-muted">{summary}</span>
              <button type="button" onClick={make} disabled={making} className={btn.primary}>
                {making ? "প্রশ্ন সাজানো হচ্ছে…" : "টেস্ট শুরু করুন"}
              </button>
            </div>
          </div>
        )}
      </PageBody>
    </>
  );
}
