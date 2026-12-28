"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useActiveTrack } from "@/components/track/TrackProvider";
import { AppPromo } from "@/components/ui/AppPromo";
import { btn, Chip, Empty, ErrorBox, ExamSelect, FilterAside, FilterBlock, PageBody, PageHead, Skeleton } from "@/components/ui/kit";
import { bn } from "@/lib/bn";
import { TabFromUrl } from "@/lib/url-sync";
import { api, apiPage } from "@/lib/client";
import type { Institution, PastExamCard } from "@/lib/types";

const TYPE_BN: Record<string, string> = { mcq: "MCQ", written: "লিখিত", viva: "ভাইভা" };

function meta(p: PastExamCard) {
  const counts = p.type_counts
    ? Object.entries(p.type_counts).map(([t, n]) => `${TYPE_BN[t] ?? t} ${bn(n)}টি`)
    : p.questions_count
      ? [`${bn(p.questions_count)}টি প্রশ্ন`]
      : [];
  return [
    p.year ? bn(p.year) : null,
    ...counts,
    p.total_marks ? `${bn(p.total_marks)} নম্বর` : null,
    p.duration_minutes ? `${bn(p.duration_minutes)} মিনিট` : null,
  ]
    .filter(Boolean)
    .join(", ");
}

export function PastExamsView() {
  const track = useActiveTrack();
  const [tab, setTab] = useState(0); // 0: by institution, 1: by year
  const [orgs, setOrgs] = useState<Institution[]>([]);
  const [org, setOrg] = useState<number | null>(null);
  const [year, setYear] = useState<number | null>(null);
  const [list, setList] = useState<PastExamCard[]>([]);
  const [page, setPage] = useState(1);
  const [last, setLast] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [years, setYears] = useState<number[]>([]);

  useEffect(() => {
    const y = new Date().getFullYear();
    setYears(Array.from({ length: 12 }, (_, i) => y - i));
  }, []);

  useEffect(() => {
    // Opened from a link: /past-exams?institution_id=5 (dropped when the track has no paper of it)
    const linked = Number(new URLSearchParams(location.search).get("institution_id")) || null;
    setOrg(linked);
    setYear(null);
    let live = true;
    api<Institution[]>("institutions", { query: { track_id: track.id } })
      .then((x) => {
        if (!live) return;
        const list = x.filter((i) => i.past_exams > 0);
        setOrgs(list);
        if (linked && !list.some((i) => i.id === linked)) setOrg((cur) => (cur === linked ? null : cur));
      })
      .catch(() => live && setOrgs([]));
    return () => {
      live = false;
    };
  }, [track.id]);

  const req = useRef(0); // only the newest answer counts (quick filter changes)
  const load = useCallback(
    async (p: number) => {
      const n = ++req.current;
      setLoading(true);
      setError(null);
      try {
        const res = await apiPage<PastExamCard>("past-exams", {
          query: { track_id: track.id, institution_id: org, year, page: p, per_page: 30 },
        });
        if (n !== req.current) return;
        setList((cur) => (p === 1 ? res.data : [...cur, ...res.data]));
        setPage(p);
        setLast(res.meta?.last_page ?? 1);
      } catch (e) {
        if (n === req.current) setError((e as Error).message);
      } finally {
        if (n === req.current) setLoading(false);
      }
    },
    [track.id, org, year],
  );

  useEffect(() => {
    load(1);
  }, [load]);


  // Group: by institution (tab 0) or by year (tab 1).
  const groups = new Map<string, PastExamCard[]>();
  for (const p of list) {
    const key = tab === 0 ? (p.institution?.name ?? "অন্যান্য") : p.year ? bn(p.year) : "সাল জানা নেই";
    groups.set(key, [...(groups.get(key) ?? []), p]);
  }

  const anyFilter = !!(org || year);

  return (
    <>
      <TabFromUrl n={2} onTab={setTab} />
      <PageHead
        icon="file"
        title="বিগত প্রশ্ন"
        sub={`${track.name} এর আসল পরীক্ষার প্রশ্নপত্র, সমাধানসহ।`}
        tabs={["প্রতিষ্ঠানভিত্তিক", "সালভিত্তিক"]}
        tab={tab}
        onTab={setTab}
      />
      <PageBody
        aside={
          <FilterAside>
            <ExamSelect />
            {orgs.length > 0 && (
              <FilterBlock title="প্রতিষ্ঠান">
                <div className="flex flex-wrap gap-1.5">
                  <Chip on={!org} onClick={() => setOrg(null)}>
                    সব
                  </Chip>
                  {orgs.map((o) => (
                    <Chip key={o.id} on={o.id === org} onClick={() => setOrg(o.id === org ? null : o.id)}>
                      {o.short_name || o.name}
                    </Chip>
                  ))}
                </div>
              </FilterBlock>
            )}
            <FilterBlock title="সাল">
              <div className="flex flex-wrap gap-1.5">
                <Chip on={!year} onClick={() => setYear(null)}>
                  সব
                </Chip>
                {years.map((y) => (
                  <Chip key={y} on={y === year} onClick={() => setYear(y === year ? null : y)}>
                    {bn(y)}
                  </Chip>
                ))}
              </div>
            </FilterBlock>
            {anyFilter && (
              <button
                type="button"
                onClick={() => {
                  setOrg(null);
                  setYear(null);
                }}
                className="h-11 rounded-xl border border-line font-semibold text-brand"
              >
                সব ফিল্টার মুছুন
              </button>
            )}
          </FilterAside>
        }
      >
        <AppPromo />
        {error && <ErrorBox text={error} onRetry={() => load(page)} />}

        {[...groups.entries()].map(([head, items]) => (
          <section key={head} aria-label={head} className="flex flex-col gap-3">
            <h2 className="flex items-baseline gap-2 text-xl font-bold">
              {head}
              <span className="text-sm font-medium text-muted">{bn(items.length)}টি প্রশ্নপত্র</span>
            </h2>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {items.map((p) => (
                <div key={p.id} className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-5">
                  <div className="flex items-start gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-navy-soft text-xs font-bold text-navy">
                      {p.institution?.short_name?.slice(0, 4) || "প্র"}
                    </span>
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <h3 className="text-base font-bold leading-snug">{p.title}</h3>
                      <span className="text-[13px] text-muted">{meta(p)}</span>
                      {p.post && <span className="text-[13px] text-muted">পদ: {p.post.name}</span>}
                      {p.cut_off?.mark != null && <span className="text-[13px] font-semibold text-print">কাট-অফ {bn(p.cut_off.mark)}</span>}
                    </div>
                  </div>
                  <div className="mt-auto flex flex-wrap gap-2">
                    <Link href={`/past-exams/${p.slug || p.id}`} className={btn.navy}>
                      প্রশ্ন দেখুন
                    </Link>
                    <Link href={`/past-exams/${p.slug || p.id}?practice=1`} className={btn.ghost}>
                      পরীক্ষা হিসেবে দিন
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}

        {loading && <Skeleton rows={page === 1 ? 3 : 1} />}
        {!loading && !error && list.length === 0 && (
          <Empty title="এই ফিল্টারে কোনো প্রশ্নপত্র নেই" sub="প্রতিষ্ঠান বা সাল বদলে দেখুন।" />
        )}
        {!loading && page < last && (
          <button type="button" onClick={() => load(page + 1)} className={`${btn.ghost} self-center`}>
            আরও দেখুন
          </button>
        )}
      </PageBody>
    </>
  );
}
