"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Column, money, MoreButton, Pill, usePaged } from "@/components/account/shared";
import type { Payment, SubscriptionRow } from "@/components/account/types";
import { useAuth } from "@/components/auth/AuthProvider";
import { RequireLogin } from "@/components/auth/RequireLogin";
import { fmtDate } from "@/components/exam/ExamCardView";
import { Icon } from "@/components/ui/Icon";
import { btn, Empty, ErrorBox, PageHead, Skeleton } from "@/components/ui/kit";
import { api } from "@/lib/client";

const STATE: Record<string, [string, "ok" | "amber" | "muted" | "brand"]> = {
  active: ["চালু", "ok"],
  upcoming: ["শুরু হবে", "amber"],
  expired: ["মেয়াদ শেষ", "muted"],
  cancelled: ["বাতিল", "brand"],
};
const PAY: Record<string, [string, "ok" | "amber" | "muted" | "brand" | "navy"]> = {
  pending: ["যাচাই হচ্ছে", "amber"],
  paid: ["পরিশোধিত", "ok"],
  failed: ["ব্যর্থ", "brand"],
  cancelled: ["বাতিল", "muted"],
  refunded: ["ফেরত", "navy"],
};

export function SubscriptionsView() {
  const [tab, setTab] = useState(0);
  return (
    <RequireLogin title="প্যাকেজ ও পেমেন্ট দেখতে লগইন করুন">
      <PageHead icon="receipt" title="প্যাকেজ ও পেমেন্ট" sub="আপনার কেনা প্যাকেজ, মেয়াদ আর পেমেন্টের ইতিহাস।" tabs={["প্যাকেজ", "পেমেন্ট"]} tab={tab} onTab={setTab} action={<Link href="/pricing" className={btn.primary}>নতুন প্যাকেজ</Link>} />
      <Column>{tab === 0 ? <Subs /> : <Payments />}</Column>
    </RequireLogin>
  );
}

function Subs() {
  const { user } = useAuth();
  const [items, setItems] = useState<SubscriptionRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = () => {
    setError(null);
    api<SubscriptionRow[]>("me/subscriptions")
      .then(setItems)
      .catch((e) => setError((e as Error).message));
  };
  useEffect(load, []);

  if (error) return <ErrorBox text={error} onRetry={load} />;
  if (!items) return <Skeleton rows={2} />;
  return (
    <>
      <div className={`flex items-center gap-4 rounded-[24px] p-6 ${user?.is_premium ? "bg-deep text-white" : "border border-line bg-surface"}`}>
        <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${user?.is_premium ? "bg-white/10 text-[#FFC56B]" : "bg-amber-soft text-amber"}`}>
          <Icon name="star" size={28} />
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <strong className="text-xl">{user?.is_premium ? "প্রিমিয়াম চালু আছে" : "ফ্রি প্ল্যান"}</strong>
          <span className={`text-sm ${user?.is_premium ? "text-[#C9D8EA]" : "text-muted"}`}>
            {user?.subscriptions.length ? user.subscriptions.map((s) => `${s.package} · ${fmtDate(s.ends_at, false)} পর্যন্ত`).join(" · ") : "প্রিমিয়াম নিলে বিজ্ঞাপন ছাড়া পড়া আর বিস্তারিত রিপোর্ট।"}
          </span>
        </div>
        {!user?.is_premium && (
          <Link href="/pricing" className={btn.primary}>
            প্রিমিয়াম নিন
          </Link>
        )}
      </div>
      {items.length === 0 ? (
        <Empty title="কোনো প্যাকেজ নেই" sub="কেনা প্যাকেজ আর তার মেয়াদ এখানে দেখা যাবে।" />
      ) : (
        items.map((s) => {
          const [label, tone] = STATE[s.state] ?? [s.state, "muted"];
          return (
            <article key={s.id} className={`flex items-center gap-4 rounded-[20px] border p-5 ${s.state === "active" ? "border-ok bg-ok-soft/40" : "border-line bg-surface"}`}>
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-soft text-amber">
                <Icon name="star" size={22} />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <strong className="text-[17px]">{s.package ?? "প্যাকেজ"}</strong>
                <span className="text-sm text-muted">
                  {fmtDate(s.starts_at, false)} – {fmtDate(s.ends_at, false)}
                  {s.ad_free ? " · বিজ্ঞাপন ছাড়া" : ""}
                </span>
              </span>
              <Pill tone={tone}>{label}</Pill>
            </article>
          );
        })
      )}
    </>
  );
}

function Payments() {
  const p = usePaged<Payment>("me/payments");
  return (
    <>
      {p.error && <ErrorBox text={p.error} onRetry={p.retry} />}
      {p.items.length > 0 && (
        <div className="overflow-hidden rounded-[20px] border border-line bg-surface">
          {p.items.map((x) => {
            const [label, tone] = PAY[x.status] ?? [x.status, "muted"];
            return (
              <Link key={x.invoice} href={`/payment/${encodeURIComponent(x.invoice)}`} className="flex items-center gap-4 border-b border-line px-5 py-4 text-ink last:border-0 hover:bg-bg">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-navy-soft text-navy">
                  <Icon name="receipt" size={20} />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <strong className="truncate">
                    {x.package ?? "প্যাকেজ"} · {money(x.payable)}
                  </strong>
                  <span className="truncate text-[13px] text-muted">
                    {x.invoice} · {fmtDate(x.created_at)}
                  </span>
                </span>
                <Pill tone={tone}>{label}</Pill>
              </Link>
            );
          })}
        </div>
      )}
      {p.loading && <Skeleton rows={p.items.length ? 1 : 3} />}
      {!p.loading && !p.error && p.items.length === 0 && <Empty title="কোনো পেমেন্ট নেই" />}
      <MoreButton loading={p.loading} hasMore={p.hasMore} onMore={p.more} />
    </>
  );
}
