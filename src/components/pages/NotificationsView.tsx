"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { notifyBell } from "@/components/account/NotificationBell";
import { Column, MoreButton, usePaged, webLink } from "@/components/account/shared";
import { RequireLogin } from "@/components/auth/RequireLogin";
import { fmtDate } from "@/components/exam/ExamCardView";
import { Icon, type IconName } from "@/components/ui/Icon";
import { btn, Empty, ErrorBox, PageHead, Skeleton } from "@/components/ui/kit";
import { api } from "@/lib/client";
import type { Notification } from "@/lib/types";

type Note = Notification & { image?: string | null };

function iconFor(n: Note): IconName {
  const l = n.link ?? "";
  if (l.startsWith("/circular")) return "job";
  if (l.startsWith("/exam") || l.startsWith("/result") || l.startsWith("/leaderboard")) return "clock";
  if (l.startsWith("/payment") || l.startsWith("/packages")) return "receipt";
  if (l.startsWith("/account")) return "star";
  return "bell";
}

export function NotificationsView() {
  return (
    <RequireLogin title="নোটিফিকেশন দেখতে লগইন করুন">
      <Inner />
    </RequireLogin>
  );
}

function Inner() {
  const router = useRouter();
  const p = usePaged<Note>("notifications", { per_page: 20 });
  const [busy, setBusy] = useState(false);
  const unread = p.items.filter((n) => !n.read).length;

  const markRead = (id: number) => {
    p.setItems((cur) => cur.map((x) => (x.id === id ? { ...x, read: true } : x)));
    api(`notifications/${id}/read`, { method: "POST" })
      .then(() => notifyBell())
      .catch(() => {});
  };

  const open = (n: Note) => {
    if (!n.read) markRead(n.id);
    const to = webLink(n.link);
    if (!to) return;
    if (to.external) window.open(to.href, "_blank", "noopener");
    else router.push(to.href);
  };

  const readAll = async () => {
    setBusy(true);
    try {
      await api("notifications/read-all", { method: "POST" });
      p.setItems((cur) => cur.map((x) => ({ ...x, read: true })));
      notifyBell();
    } catch {
      /* ignore */
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHead
        icon="bell"
        title="নোটিফিকেশন"
        sub="পরীক্ষা, ফলাফল, সার্কুলার আর পেমেন্টের খবর।"
        action={
          <button type="button" onClick={readAll} disabled={busy || unread === 0} className={btn.ghost}>
            <Icon name="check" size={18} stroke={2.6} /> সব পড়া হয়েছে
          </button>
        }
      />
      <Column>
        {p.error && <ErrorBox text={p.error} onRetry={p.retry} />}
        {p.items.length > 0 && (
          <ul className="flex flex-col overflow-hidden rounded-xl border border-line bg-surface">
            {p.items.map((n) => (
              <li key={n.id} className="border-b border-line last:border-0">
                <button type="button" onClick={() => open(n)} className={`flex w-full items-start gap-3.5 px-5 py-4 text-left transition hover:bg-bg ${n.read ? "" : "bg-navy-soft/60"}`}>
                  <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${n.read ? "bg-bg text-muted" : "bg-navy text-surface"}`}>
                    <Icon name={iconFor(n)} size={20} />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className={`leading-snug ${n.read ? "font-semibold" : "font-bold"}`}>{n.title}</span>
                    {n.body && <span className="text-[15px] leading-relaxed text-muted">{n.body}</span>}
                    {n.image && (
                      // eslint-disable-next-line @next/next/no-img-element -- image from the API
                      <img src={n.image} alt="" className="mt-2 max-h-48 w-full max-w-md rounded-xl object-cover" />
                    )}
                    <span className="mt-1 text-xs text-muted">{fmtDate(n.created_at)}</span>
                  </span>
                  {!n.read ? <span aria-label="নতুন" className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-red" /> : webLink(n.link) ? <Icon name="chevRight" size={18} className="mt-3 shrink-0 text-muted" /> : null}
                </button>
              </li>
            ))}
          </ul>
        )}
        {p.loading && <Skeleton rows={p.items.length ? 1 : 3} />}
        {!p.loading && !p.error && p.items.length === 0 && <Empty title="কোনো নোটিফিকেশন নেই" sub="নতুন পরীক্ষা, ফলাফল বা সার্কুলারের খবর এলে এখানে দেখাবে।" />}
        <MoreButton loading={p.loading} hasMore={p.hasMore} onMore={p.more} />
      </Column>
    </>
  );
}
