"use client";

import Link from "next/link";
import { Column, MoreButton, Pill, usePaged } from "@/components/account/shared";
import type { Submission } from "@/components/account/types";
import { RequireLogin } from "@/components/auth/RequireLogin";
import { fmtDate } from "@/components/exam/ExamCardView";
import { Icon, type IconName } from "@/components/ui/Icon";
import { btn, Empty, ErrorBox, PageHead, Skeleton } from "@/components/ui/kit";
import { bn } from "@/lib/bn";

const STATUS: Record<string, [string, "amber" | "ok" | "brand" | "navy", IconName]> = {
  pending: ["যাচাই হচ্ছে", "amber", "clock"],
  accepted: ["গৃহীত", "ok", "check"],
  rejected: ["বাতিল", "brand", "close"],
  duplicate: ["আগেই আছে", "navy", "copy"],
};

export function SubmissionsView() {
  return (
    <RequireLogin title="আপনার পাঠানো প্রশ্ন দেখতে লগইন করুন">
      <PageHead
        icon="upload"
        title="আমার পাঠানো প্রশ্ন"
        sub="যাচাইয়ের পর প্রতিটি নতুন প্রশ্নের জন্য পয়েন্ট পাবেন।"
        action={
          <Link href="/account/submit" className={btn.primary}>
            <Icon name="plus" size={18} stroke={2.6} /> নতুন পাঠান
          </Link>
        }
      />
      <Column>
        <List />
      </Column>
    </RequireLogin>
  );
}

function List() {
  const p = usePaged<Submission>("me/submissions");
  return (
    <>
      {p.error && <ErrorBox text={p.error} onRetry={p.retry} />}
      {p.items.map((s) => {
        const [label, tone, icon] = STATUS[s.status] ?? [s.status, "amber", "clock"];
        return (
          <article key={s.id} className="flex flex-col gap-3 rounded-[20px] border border-line bg-surface p-5">
            <div className="flex items-start gap-3">
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tone === "ok" ? "bg-ok-soft text-ok" : tone === "brand" ? "bg-brand-soft text-brand" : tone === "navy" ? "bg-navy-soft text-navy" : "bg-amber-soft text-amber"}`}>
                <Icon name={icon} size={20} stroke={2.4} />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <strong className="text-[17px] leading-snug">{s.exam_name}</strong>
                <span className="text-[13px] text-muted">{fmtDate(s.created_at)}</span>
              </span>
              <span className="flex flex-col items-end gap-1">
                <Pill tone={tone}>{label}</Pill>
                {s.points > 0 && <strong className="font-display text-ok">+{bn(s.points)} পয়েন্ট</strong>}
              </span>
            </div>
            {s.admin_note && <p className="rounded-xl bg-bg px-3.5 py-2.5 text-sm leading-relaxed text-muted">{s.admin_note}</p>}
            {s.files.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {s.files.map((f, i) =>
                  /\.pdf($|\?)/i.test(f) ? (
                    <a key={f} href={f} target="_blank" rel="noopener" className="flex h-16 w-16 flex-col items-center justify-center rounded-xl border border-line bg-bg text-xs font-bold text-brand">
                      <Icon name="file" size={20} /> PDF
                    </a>
                  ) : (
                    <a key={f} href={f} target="_blank" rel="noopener" aria-label={`ছবি ${bn(i + 1)}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- uploaded file from the API */}
                      <img src={f} alt="" className="h-16 w-16 rounded-xl border border-line object-cover" />
                    </a>
                  ),
                )}
              </div>
            )}
          </article>
        );
      })}
      {p.loading && <Skeleton rows={p.items.length ? 1 : 3} />}
      {!p.loading && !p.error && p.items.length === 0 && (
        <Empty title="এখনো কিছু পাঠাননি" sub="যে পরীক্ষা দিয়েছেন তার প্রশ্নের ছবি পাঠিয়ে পয়েন্ট জিতুন।" action={<Link href="/account/submit" className={btn.primary}>প্রশ্ন পাঠান</Link>} />
      )}
      <MoreButton loading={p.loading} hasMore={p.hasMore} onMore={p.more} />
    </>
  );
}
