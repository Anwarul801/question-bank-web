"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { card, Column, copyText, Pill } from "@/components/account/shared";
import type { PointsData } from "@/components/account/types";
import { RequireLogin } from "@/components/auth/RequireLogin";
import { fmtDate } from "@/components/exam/ExamCardView";
import { Icon, type IconName } from "@/components/ui/Icon";
import { btn, Empty, ErrorBox, PageHead, Skeleton } from "@/components/ui/kit";
import { bn } from "@/lib/bn";
import { apiJson } from "@/lib/client";

type PointsPage = { data: PointsData; meta?: { current_page: number; last_page: number } };

export function PointsView() {
  return (
    <RequireLogin title="পয়েন্ট দেখতে লগইন করুন">
      <PageHead icon="gift" title="পয়েন্ট ও রেফারেল" sub="বন্ধুদের আমন্ত্রণ জানান, প্রশ্ন পাঠান, ভুল ধরিয়ে দিন — পয়েন্ট জমান।" />
      <Column>
        <Inner />
      </Column>
    </RequireLogin>
  );
}

function Inner() {
  const [d, setD] = useState<PointsData | null>(null);
  const [page, setPage] = useState(1);
  const [last, setLast] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const load = useCallback(async (p: number) => {
    setLoading(true);
    setError(null);
    try {
      const r = await apiJson<PointsPage>("me/points", { query: { page: p } });
      const got = { ...r.data, earn: r.data?.earn ?? {}, history: Array.isArray(r.data?.history) ? r.data.history : [] };
      setD((cur) => (p === 1 || !cur ? got : { ...got, history: [...cur.history, ...got.history] }));
      setPage(p);
      setLast(r.meta?.last_page ?? 1);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(1);
  }, [load]);

  if (error && !d) return <ErrorBox text={error} onRetry={() => load(1)} />;
  if (!d) return <Skeleton rows={3} />;

  const code = d.referral_code ?? "";
  const share = async () => {
    const text = d.share_text || code;
    const url = typeof location !== "undefined" ? `${location.origin}/register?ref=${encodeURIComponent(code)}` : "";
    if (navigator.share) {
      try {
        await navigator.share({ text, url });
        return;
      } catch {
        /* cancelled: fall back to copy */
      }
    }
    if (await copyText(`${text} ${url}`)) setNote("শেয়ারের লেখা কপি হয়েছে, যেখানে খুশি পেস্ট করুন।");
  };

  const earn: [IconName, string, number | undefined, string | null][] = [
    ["user", "বন্ধু প্রথম প্যাকেজ কিনলে", d.earn.referral, null],
    ["upload", "প্রশ্ন পাঠালে (প্রতি প্রশ্ন)", d.earn.per_question, "/account/submit"],
    ["flag", "সঠিক ভুল ধরিয়ে দিলে", d.earn.report, null],
  ];

  return (
    <>
      <div className="relative flex flex-col gap-5 overflow-hidden rounded-2xl bg-deep p-6 text-white md:flex-row md:items-center md:p-8">
        <div aria-hidden="true" className="absolute -right-24 -top-32 h-[320px] w-[320px] rounded-full bg-[radial-gradient(circle,rgba(242,165,22,.35),transparent_65%)]" />
        <div className="relative flex flex-col items-start gap-1 md:flex-1">
          <span className="flex items-center gap-2 text-[#FFC56B]">
            <Icon name="star" size={22} /> আপনার পয়েন্ট
          </span>
          <strong className="font-display text-6xl leading-none">{bn(d.balance)}</strong>
          <span className="text-sm text-[#C9D8EA]">{bn(d.referrals)} জন আপনার কোডে যোগ দিয়েছেন</span>
        </div>
        <div className="relative flex flex-col gap-3 md:w-[360px]">
          <div className="flex items-center gap-2 rounded-2xl border border-white/20 bg-white/10 py-2 pl-4 pr-2">
            <span className="flex flex-1 flex-col">
              <span className="text-xs text-[#C9D8EA]">রেফারেল কোড</span>
              <strong className="select-all font-display text-2xl tracking-widest">{code || "—"}</strong>
            </span>
            <button
              type="button"
              disabled={!code}
              onClick={async () => {
                if (await copyText(code)) setNote("কোড কপি হয়েছে।");
              }}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-white/15 px-3 text-sm font-semibold"
            >
              <Icon name="copy" size={16} /> কপি
            </button>
          </div>
          <button type="button" onClick={share} disabled={!code} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-white font-semibold text-[#0a2f55]">
            <Icon name="share" size={18} /> বন্ধুদের সাথে শেয়ার করুন
          </button>
          {note && (
            <span role="status" className="text-sm text-[#7FE0A6]">
              {note}
            </span>
          )}
        </div>
      </div>

      <section className={`${card} flex flex-col gap-1`} aria-label="কীভাবে পয়েন্ট পাবেন">
        <h2 className="mb-2 text-lg font-bold">কীভাবে পয়েন্ট পাবেন</h2>
        {earn.map(([icon, title, n, href]) => {
          const row = (
            <>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy-soft text-navy">
                <Icon name={icon} size={19} />
              </span>
              <span className="flex-1 font-semibold">{title}</span>
              <Pill tone="ok">+{bn(n ?? 0)}</Pill>
            </>
          );
          return href ? (
            <Link key={title} href={href} className="flex items-center gap-3 rounded-xl px-1 py-2 text-ink hover:bg-bg">
              {row}
            </Link>
          ) : (
            <div key={title} className="flex items-center gap-3 px-1 py-2">
              {row}
            </div>
          );
        })}
      </section>

      <section className="flex flex-col gap-3" aria-label="ইতিহাস">
        <h2 className="text-lg font-bold">ইতিহাস</h2>
        {d.history.length === 0 ? (
          <Empty title="এখনো কোনো পয়েন্ট নেই" sub="প্রশ্ন পাঠিয়ে বা বন্ধুকে আমন্ত্রণ জানিয়ে প্রথম পয়েন্ট পান।" action={<Link href="/account/submit" className={btn.navy}>প্রশ্ন পাঠান</Link>} />
        ) : (
          <div className="overflow-hidden rounded-xl border border-line bg-surface">
            {d.history.map((h, i) => (
              <div key={i} className="flex items-center gap-3 border-b border-line px-5 py-3.5 last:border-0">
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${h.points < 0 ? "bg-brand-soft text-brand" : "bg-ok-soft text-ok"}`}>
                  <Icon name={h.points < 0 ? "close" : "plus"} size={16} stroke={2.6} />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="font-semibold">{h.description || h.reason_label || h.reason}</span>
                  <span className="text-xs text-muted">{fmtDate(h.created_at)}</span>
                </span>
                <strong className={`font-display text-lg ${h.points < 0 ? "text-brand" : "text-ok"}`}>
                  {h.points > 0 ? "+" : ""}
                  {bn(h.points)}
                </strong>
              </div>
            ))}
          </div>
        )}
        {error && <ErrorBox text={error} onRetry={() => load(page + 1)} />}
        {loading && <Skeleton rows={1} />}
        {!loading && page < last && (
          <button type="button" onClick={() => load(page + 1)} className={`${btn.ghost} self-center`}>
            আরও দেখুন
          </button>
        )}
      </section>
    </>
  );
}
