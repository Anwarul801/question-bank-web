"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Column, daysUntil, MoreButton, Pill, timeLeft, useNow, usePaged } from "@/components/account/shared";
import { JOB_STATUSES, type MyJob } from "@/components/account/types";
import { useAuth } from "@/components/auth/AuthProvider";
import { errorText } from "@/components/auth/AuthUi";
import { RequireLogin } from "@/components/auth/RequireLogin";
import { fmtDate } from "@/components/exam/ExamCardView";
import { CircularRow } from "@/components/pages/CircularsView";
import { useActiveTrack } from "@/components/track/TrackProvider";
import { Icon, type IconName } from "@/components/ui/Icon";
import { btn, Empty, ErrorBox, PageHead, Skeleton } from "@/components/ui/kit";
import { api } from "@/lib/client";
import { TabFromUrl } from "@/lib/url-sync";
import type { CircularCard } from "@/lib/types";

const TOOLS: [IconName, string, string][] = [
  ["image", "ছবি রিসাইজ", "/tools/photo"],
  ["pen", "স্বাক্ষর রিসাইজ", "/tools/photo?kind=signature"],
  ["shield", "যোগ্যতার তথ্য", "/account/profile"],
  ["money", "বেতন হিসাব", "/salary"],
];

export function JobsView() {
  const [tab, setTab] = useState(0);
  return (
    <>
      <TabFromUrl n={3} onTab={setTab} />
      <PageHead
        icon="job"
        title="আমার চাকরি"
        sub="ফলো করা সার্কুলার, আবেদনের শেষ দিন, এডমিট আর পরীক্ষার রিমাইন্ডার।"
        tabs={["আমার চাকরি", "আবেদন চলছে", "আসন্ন পরীক্ষা"]}
        tab={tab}
        onTab={setTab}
        action={<Link href="/circulars" className={btn.outline}>সব সার্কুলার</Link>}
      />
      <Column>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {TOOLS.map(([icon, label, href]) => (
            <Link key={href} href={href} className="flex items-center gap-3 rounded-[18px] border border-line bg-surface p-3.5 text-ink hover:border-navy">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy-soft text-navy">
                <Icon name={icon} size={19} />
              </span>
              <span className="text-sm font-bold leading-tight">{label}</span>
            </Link>
          ))}
        </div>
        {tab === 0 && (
          <RequireLogin title="ফলো করা সার্কুলার দেখতে লগইন করুন" sub="সার্কুলার ফলো করলে আবেদনের শেষ দিন, এডমিট, পরীক্ষা আর ফলাফলের আগে মনে করিয়ে দেব।">
            <Mine />
          </RequireLogin>
        )}
        {tab === 1 && <Circulars key="open" state="open" empty="এখন আপনার ট্র্যাকে কোনো আবেদন চলছে না।" />}
        {tab === 2 && <Circulars key="exam" state="upcoming_exam" empty="আসন্ন কোনো পরীক্ষা নেই।" />}
      </Column>
    </>
  );
}

function Clash({ items }: { items: MyJob[] }) {
  const now = useNow();
  const byDay = new Map<string, string[]>();
  for (const j of items) {
    if (!j.next?.key.includes("exam")) continue;
    const at = new Date(j.next.at);
    if (!now || at.getTime() < now) continue;
    const day = at.toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
    byDay.set(day, [...(byDay.get(day) ?? []), j.circular.title]);
  }
  const clashes = [...byDay.entries()].filter(([, v]) => v.length > 1);
  if (!clashes.length) return null;
  return (
    <div role="alert" className="flex gap-3 rounded-[20px] bg-brand-soft p-4 text-brand">
      <Icon name="alert" size={22} className="shrink-0" />
      <div className="flex flex-col gap-1">
        <strong>একই দিনে একাধিক পরীক্ষা!</strong>
        {clashes.map(([day, titles]) => (
          <span key={day} className="text-sm">
            {fmtDate(`${day}T12:00:00+06:00`, false)}: {titles.join(" · ")}
          </span>
        ))}
        <span className="text-[13px] opacity-80">সময় আর কেন্দ্র মিলিয়ে কোনটা দেবেন আগেই ঠিক করে নিন।</span>
      </div>
    </div>
  );
}

function Mine() {
  const p = usePaged<MyJob>("me/jobs", { per_page: 30 });
  return (
    <>
      {p.error && <ErrorBox text={p.error} onRetry={p.retry} />}
      <Clash items={p.items} />
      {p.items.map((j) => (
        <JobCard
          key={j.circular.id}
          j={j}
          onChange={(nj) => p.setItems((cur) => cur.map((x) => (x.circular.id === j.circular.id ? nj : x)))}
          onRemove={() => p.setItems((cur) => cur.filter((x) => x.circular.id !== j.circular.id))}
        />
      ))}
      {p.loading && <Skeleton rows={p.items.length ? 1 : 3} />}
      {!p.loading && !p.error && p.items.length === 0 && (
        <Empty
          title="এখনো কোনো সার্কুলার ফলো করেননি"
          sub="সার্কুলার খুলে “ফলো করুন” চাপলে আবেদনের শেষ দিন, এডমিট, পরীক্ষা আর ফলাফলের আগে মনে করিয়ে দেব।"
          action={<Link href="/circulars" className={btn.primary}>সার্কুলার দেখুন</Link>}
        />
      )}
      <MoreButton loading={p.loading} hasMore={p.hasMore} onMore={p.more} />
    </>
  );
}

function JobCard({ j, onChange, onRemove }: { j: MyJob; onChange: (j: MyJob) => void; onRemove: () => void }) {
  const c = j.circular;
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [note, setNote] = useState(j.note ?? "");
  const now = useNow();
  const closed = j.status === "selected" || j.status === "not_selected";
  const days = daysUntil(j.next?.at);

  const patch = async (body: { status?: string; note?: string | null }) => {
    setBusy(true);
    setErr(null);
    try {
      onChange(await api<MyJob>(`circulars/${c.slug}/follow`, { method: "PATCH", body }));
      return true;
    } catch (e) {
      setErr(errorText(e));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const unfollow = async () => {
    if (!confirm("এই সার্কুলার আর ফলো করবেন না? রিমাইন্ডার বন্ধ হয়ে যাবে।")) return;
    setBusy(true);
    try {
      await api(`circulars/${c.slug}/follow`, { method: "DELETE" });
      onRemove();
    } catch (e) {
      setErr(errorText(e));
      setBusy(false);
    }
  };

  const dates: [string, string | null][] = [
    ["আবেদনের শেষ", c.apply_end],
    ["এডমিট কার্ড", c.admit_card_at],
    ["পরীক্ষা", c.exam_at],
    ["ফলাফল", c.result_at],
  ];

  return (
    <article className={`flex flex-col gap-4 rounded-[20px] border bg-surface p-5 ${closed ? "border-line opacity-90" : "border-line"}`}>
      <div className="flex items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <Link href={`/circulars/${c.slug}`} className="text-[17px] font-bold leading-snug text-ink">
            {c.title}
          </Link>
          {c.institution && <span className="text-sm text-muted">{c.institution}</span>}
        </div>
        <div className="flex flex-col items-end gap-1">
          <Pill tone={j.status === "selected" ? "ok" : j.status === "not_selected" ? "muted" : j.status === "following" ? "navy" : "amber"}>{j.status_label}</Pill>
          {j.eligibility === "eligible" && <Pill tone="ok">যোগ্য</Pill>}
          {j.eligibility === "not_eligible" && <Pill tone="brand">যোগ্য নন</Pill>}
        </div>
      </div>

      {j.next ? (
        <div className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-[15px] font-semibold ${days !== null && days <= 3 ? "bg-brand-soft text-brand" : "bg-amber-soft text-amber"}`}>
          <Icon name="clock" size={18} />
          <span className="flex-1">
            {j.next.label}: {fmtDate(j.next.at)} · {timeLeft(j.next.at)}
          </span>
        </div>
      ) : (
        <div className="flex items-center gap-2.5 rounded-xl bg-bg px-3.5 py-2.5 text-[15px] text-muted">
          <Icon name="flag" size={18} /> সব তারিখ পার হয়ে গেছে
        </div>
      )}

      <dl className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
        {dates
          .filter(([, v]) => v)
          .map(([k, v]) => {
            const past = !!now && new Date(v as string).getTime() < now;
            return (
              <div key={k} className={`flex flex-col rounded-xl px-3 py-2 ${past ? "bg-bg text-muted" : "bg-navy-soft"}`}>
                <dt className="text-xs">{k}</dt>
                <dd className={`font-semibold ${past ? "line-through" : "text-ink"}`}>{fmtDate(v, false)}</dd>
              </div>
            );
          })}
      </dl>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-bold">আমার অবস্থা</span>
        <div className="flex flex-wrap gap-1.5">
          {JOB_STATUSES.map(([k, l]) => (
            <button
              key={k}
              type="button"
              disabled={busy}
              aria-pressed={j.status === k}
              onClick={() => j.status !== k && patch({ status: k })}
              className={`min-h-9 rounded-full border px-3 py-1.5 text-[13px] transition ${j.status === k ? "border-navy bg-navy font-semibold text-surface" : "border-line bg-surface hover:border-navy"}`}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      {editing ? (
        <form
          className="flex flex-col gap-2"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await patch({ note: note.trim() || null })) setEditing(false);
          }}
        >
          <label htmlFor={`note-${c.id}`} className="text-sm font-bold">
            নোট
          </label>
          <textarea id={`note-${c.id}`} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} rows={3} placeholder="যেমন: User ID, পাসওয়ার্ড কোথায় লেখা, কেন্দ্র…" className="rounded-xl border border-line bg-surface px-3.5 py-2.5 text-[15px] text-ink" />
          <div className="flex gap-2">
            <button type="submit" disabled={busy} className={btn.navy}>
              সেভ
            </button>
            <button type="button" onClick={() => (setEditing(false), setNote(j.note ?? ""))} className={btn.ghost}>
              বাতিল
            </button>
          </div>
        </form>
      ) : (
        j.note && <p className="whitespace-pre-line rounded-xl bg-bg px-3.5 py-2.5 text-sm leading-relaxed">{j.note}</p>
      )}

      {err && <p className="text-sm text-brand">{err}</p>}

      <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
        {c.apply_url && !closed && (
          <a href={c.apply_url} target="_blank" rel="noopener nofollow" className={btn.primary}>
            <Icon name="external" size={16} /> আবেদন করুন
          </a>
        )}
        <Link href={`/circulars/${c.slug}`} className={btn.ghost}>
          বিস্তারিত ও চেকলিস্ট
        </Link>
        {!editing && (
          <button type="button" onClick={() => setEditing(true)} className="inline-flex h-11 items-center gap-1.5 px-2 text-sm font-semibold text-navy">
            <Icon name="pen" size={15} /> {j.note ? "নোট বদলান" : "নোট লিখুন"}
          </button>
        )}
        <button type="button" onClick={unfollow} disabled={busy} className="ml-auto inline-flex h-11 items-center gap-1.5 px-2 text-sm font-semibold text-brand">
          আনফলো
        </button>
      </div>
    </article>
  );
}

function Circulars({ state, empty }: { state: string; empty: string }) {
  const track = useActiveTrack();
  const { user } = useAuth();
  const router = useRouter();
  const p = usePaged<CircularCard>("circulars", { state, track_id: track.id, per_page: 20 });
  const [err, setErr] = useState<string | null>(null);

  const follow = async (c: CircularCard) => {
    if (!user) return router.push(`/login?next=${encodeURIComponent("/jobs")}`);
    try {
      await api(`circulars/${c.slug}/follow`, { method: c.following ? "DELETE" : "POST" });
      p.setItems((cur) => cur.map((x) => (x.id === c.id ? { ...x, following: !c.following } : x)));
    } catch (e) {
      setErr(errorText(e));
    }
  };

  return (
    <>
      <span className="text-sm text-muted">দেখাচ্ছে: {track.name}</span>
      {(p.error || err) && <ErrorBox text={(p.error || err) as string} onRetry={p.error ? p.retry : undefined} />}
      {p.items.map((c) => (
        <CircularRow key={c.id} c={c} onFollow={follow} />
      ))}
      {p.loading && <Skeleton rows={p.items.length ? 1 : 3} />}
      {!p.loading && !p.error && p.items.length === 0 && <Empty title={empty} sub="অন্য পরীক্ষা বাছাই করুন বা সব সার্কুলার দেখুন।" action={<Link href="/circulars" className={btn.navy}>সব সার্কুলার</Link>} />}
      <MoreButton loading={p.loading} hasMore={p.hasMore} onMore={p.more} />
    </>
  );
}
