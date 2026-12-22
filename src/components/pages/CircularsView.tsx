"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { fmtDate } from "@/components/exam/ExamCardView";
import { useActiveTrack, useTrack } from "@/components/track/TrackProvider";
import { btn, Chip, Empty, ErrorBox, ExamSelect, FilterAside, FilterBlock, PageBody, PageHead, Skeleton } from "@/components/ui/kit";
import { bn } from "@/lib/bn";
import { TabFromUrl } from "@/lib/url-sync";
import { api, apiPage } from "@/lib/client";
import { SITE } from "@/lib/site";
import { findByName } from "@/lib/tracks";
import type { CircularCard } from "@/lib/types";

const TYPES: [string, string | null][] = [
  ["সব", null],
  ["সরকারি", "Govt Jobs"],
  ["ব্যাংক", "Bank"],
  ["ভর্তি", "University Admission"],
];

function daysLeft(iso: string | null) {
  if (!iso) return null;
  return Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000);
}

export function CircularRow({ c, onFollow }: { c: CircularCard; onFollow: (c: CircularCard) => void }) {
  const d = daysLeft(c.apply_end);
  return (
    <article className="flex flex-wrap items-center gap-4 rounded-[20px] border border-line bg-surface p-5">
      <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-1.5">
        <div className="flex flex-wrap gap-1.5 text-xs font-semibold">
          {c.institution && <span className="rounded-md bg-navy-soft px-2 py-0.5 text-navy">{c.institution}</span>}
          {c.is_open ? <span className="rounded-md bg-ok-soft px-2 py-0.5 text-ok">আবেদন চলছে</span> : <span className="rounded-md bg-bg px-2 py-0.5 text-muted">আবেদন বন্ধ</span>}
          {c.exam_at && <span className="rounded-md bg-amber-soft px-2 py-0.5 text-amber">পরীক্ষা: {fmtDate(c.exam_at, false)}</span>}
        </div>
        <h3 className="text-[17px] font-bold leading-snug">
          <Link href={`/circulars/${c.slug}`} className="text-ink">
            {c.title}
          </Link>
        </h3>
        <span className="flex flex-wrap gap-x-3 text-[13px] text-muted">
          {c.published_on && <span>প্রকাশ: {fmtDate(c.published_on, false)}</span>}
          {c.source_url && (
            <a href={c.source_url} target="_blank" rel="noopener nofollow" className="font-semibold text-navy">
              অফিসিয়াল উৎস ↗
            </a>
          )}
        </span>
      </div>
      {c.apply_end && (
        <div className="flex flex-col items-center rounded-xl bg-bg px-3.5 py-2 text-center">
          <span className="text-xs text-muted">আবেদনের শেষ দিন</span>
          <strong className="text-[15px]">{fmtDate(c.apply_end, false)}</strong>
          {d !== null && d >= 0 && <span className={`text-xs font-bold ${d <= 3 ? "text-brand" : "text-amber"}`}>{bn(d)} দিন বাকি</span>}
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <Link href="/questions" className={btn.navy}>
          প্রস্তুতি নিন
        </Link>
        <button type="button" aria-pressed={!!c.following} onClick={() => onFollow(c)} className={c.following ? btn.ghost : btn.outline}>
          {c.following ? "ফলো করছেন" : "ফলো করুন"}
        </button>
      </div>
    </article>
  );
}

export function CircularsView() {
  const track = useActiveTrack();
  const { groups } = useTrack();
  const { user } = useAuth();
  const router = useRouter();
  const [tab, setTab] = useState(0); // 0 my track, 1 all
  const [type, setType] = useState(0);
  const [open, setOpen] = useState(true);
  const [list, setList] = useState<CircularCard[]>([]);
  const [page, setPage] = useState(1);
  const [last, setLast] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const roots = groups.flatMap((g) => g.cats);
  const typeTrack = TYPES[type][1] ? findByName(roots, TYPES[type][1] as string)?.id : null;
  const trackId = tab === 0 ? track.id : typeTrack;

  const req = useRef(0); // only the newest answer counts (quick filter changes)
  const load = useCallback(
    async (p: number) => {
      const n = ++req.current;
      setLoading(true);
      setError(null);
      try {
        const res = await apiPage<CircularCard>("circulars", { query: { track_id: trackId, state: open ? "open" : null, page: p, per_page: 20 } });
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
    [trackId, open],
  );

  useEffect(() => {
    load(1);
  }, [load]);

  const follow = async (c: CircularCard) => {
    if (!user) {
      router.push(`/login?next=/circulars/${c.slug}`);
      return;
    }
    try {
      await api(`circulars/${c.slug}/follow`, { method: c.following ? "DELETE" : "POST" });
      setList((cur) => cur.map((x) => (x.id === c.id ? { ...x, following: !c.following } : x)));
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <>
      <TabFromUrl n={2} onTab={setTab} />
      <PageHead
        icon="bell"
        title="চাকরির সার্কুলার"
        sub="নতুন নিয়োগ আর ভর্তির বিজ্ঞপ্তি, শেষ তারিখসহ। ফলো করলে রিমাইন্ডার পাবেন।"
        tabs={["আমার ট্র্যাক", "সব সার্কুলার"]}
        tab={tab}
        onTab={setTab}
      />
      <PageBody
        aside={
          <FilterAside>
            <ExamSelect />
            {tab === 1 && (
              <FilterBlock title="ধরন">
                <div className="flex flex-wrap gap-1.5">
                  {TYPES.map(([t], i) => (
                    <Chip key={t} on={i === type} onClick={() => setType(i)}>
                      {t}
                    </Chip>
                  ))}
                </div>
              </FilterBlock>
            )}
            <FilterBlock title="আবেদন">
              <div className="flex flex-wrap gap-1.5">
                <Chip on={open} onClick={() => setOpen(true)}>
                  আবেদন চলছে
                </Chip>
                <Chip on={!open} onClick={() => setOpen(false)}>
                  সব
                </Chip>
              </div>
            </FilterBlock>
            <div className="flex flex-col gap-2 rounded-2xl bg-navy-soft p-4">
              <strong className="text-[15px]">নতুন সার্কুলারের খবর</strong>
              <span className="text-sm leading-relaxed text-muted">অ্যাপে আপনার পরীক্ষার নতুন সার্কুলার আর ফলো করা পদের শেষ তারিখের আগে নোটিফিকেশন পাবেন।</span>
              <a href={SITE.playStore} className={btn.navy}>
                অ্যাপ ডাউনলোড
              </a>
            </div>
          </FilterAside>
        }
      >
        <span className="text-sm text-muted">দেখাচ্ছে: {tab === 0 ? track.name : TYPES[type][0]} · {open ? "আবেদন চলছে" : "সব"}</span>
        {error && <ErrorBox text={error} onRetry={() => load(page)} />}
        {list.map((c) => (
          <CircularRow key={c.id} c={c} onFollow={follow} />
        ))}
        {loading && <Skeleton rows={page === 1 ? 3 : 1} />}
        {!loading && !error && list.length === 0 && <Empty title="এই ধরনের কোনো সার্কুলার এখন নেই" sub="অন্য ধরন বা সব সার্কুলার দেখুন।" />}
        {!loading && page < last && (
          <button type="button" onClick={() => load(page + 1)} className={`${btn.ghost} self-center`}>
            আরও দেখুন
          </button>
        )}
      </PageBody>
    </>
  );
}
