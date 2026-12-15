"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { errorText, Field, Msg } from "@/components/auth/AuthUi";
import { examMeta, fmtDate } from "@/components/exam/ExamCardView";
import { useActiveTrack } from "@/components/track/TrackProvider";
import { btn, Empty, ExamSelect, Html, PageBody, PageHead, Skeleton } from "@/components/ui/kit";
import { bn } from "@/lib/bn";
import { api, apiPage } from "@/lib/client";
import { useSaved } from "@/lib/saved";
import type { AttemptRow, ExamCard, Notification } from "@/lib/types";

const TABS = ["সারসংক্ষেপ", "ফলাফলের ইতিহাস", "সেভ করা প্রশ্ন", "নোটিফিকেশন", "প্রোফাইল"];

export function DashboardView() {
  const { user, ready, signOut, refresh } = useAuth();
  const track = useActiveTrack();
  const router = useRouter();
  const saved = useSaved();
  const [tab, setTab] = useState(0);
  const [attempts, setAttempts] = useState<AttemptRow[] | null>(null);
  const [notes, setNotes] = useState<Notification[] | null>(null);
  const [live, setLive] = useState<ExamCard | null>(null);

  useEffect(() => {
    if (!user) return;
    apiPage<AttemptRow>("me/attempts", { query: { per_page: 50 } })
      .then((r) => setAttempts(r.data))
      .catch(() => setAttempts([]));
    api<{ live_exams: ExamCard[] }>("home", { query: { track_id: track.id } })
      .then((h) => setLive(h.live_exams[0] ?? null))
      .catch(() => setLive(null));
  }, [user, track.id]);

  useEffect(() => {
    if (!user || tab !== 3) return;
    apiPage<Notification>("notifications")
      .then((r) => setNotes(r.data))
      .catch(() => setNotes([]));
  }, [user, tab]);

  if (!ready) return <div className="container-x pt-8"><Skeleton rows={2} /></div>;
  if (!user)
    return (
      <div className="container-x max-w-[640px] py-16">
        <Empty
          title="ড্যাশবোর্ড দেখতে লগইন করুন"
          sub="আপনার টেস্টের ফলাফল, সেভ করা প্রশ্ন আর অগ্রগতি এখানে থাকবে।"
          action={
            <div className="flex gap-2">
              <Link href="/login" className={btn.navy}>লগইন</Link>
              <Link href="/register" className={btn.primary}>ফ্রি অ্যাকাউন্ট</Link>
            </div>
          }
        />
      </div>
    );

  const done = (attempts ?? []).filter((a) => a.score !== null);
  const avg = done.length ? Math.round(done.reduce((s, a) => s + ((a.score ?? 0) / (a.total_marks || 1)) * 100, 0) / done.length) : 0;
  const best = done.length ? Math.max(...done.map((a) => Math.round(((a.score ?? 0) / (a.total_marks || 1)) * 100))) : 0;
  const stats: [string, string, string][] = [
    ["দেওয়া টেস্ট", bn(attempts?.length ?? 0), "মোট"],
    ["গড় স্কোর", `${bn(avg)}%`, "ফল প্রকাশিত টেস্টে"],
    ["সেরা স্কোর", `${bn(best)}%`, "এখন পর্যন্ত"],
    ["পয়েন্ট", bn(user.points), "প্রশ্ন পাঠিয়ে আর রিপোর্ট করে"],
  ];
  const plan = user.is_premium ? (user.subscriptions[0] ? `${user.subscriptions[0].package} · ${fmtDate(user.subscriptions[0].ends_at, false)} পর্যন্ত` : "প্রিমিয়াম") : "ফ্রি প্ল্যান";

  return (
    <>
      <PageHead icon="grid" title="আমার ড্যাশবোর্ড" sub={`স্বাগতম, ${user.name}। ${track.chosen ? track.name + " এর প্রস্তুতি।" : "আপনার পরীক্ষা বাছাই করুন।"}`} tabs={TABS} tab={tab} onTab={setTab} />
      <PageBody
        aside={
          <aside aria-label="প্রোফাইল" className="flex flex-col gap-4 rounded-[20px] border border-line bg-surface p-5 lg:sticky lg:top-24 lg:w-[290px] lg:shrink-0 lg:self-start">
            <div className="flex items-center gap-3">
              {user.avatar ? (
                // eslint-disable-next-line @next/next/no-img-element -- avatar from Google / the API
                <img src={user.avatar} alt="" className="h-14 w-14 rounded-full object-cover" />
              ) : (
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-navy-soft text-xl font-bold text-navy">{user.name.slice(0, 1)}</span>
              )}
              <span className="flex min-w-0 flex-col">
                <strong className="truncate text-[17px]">{user.name}</strong>
                <span className="truncate text-sm text-muted">{user.email}</span>
              </span>
            </div>
            <div className="flex flex-col gap-1 rounded-xl bg-bg p-3.5">
              <span className="text-[13px] text-muted">প্ল্যান</span>
              <strong>{plan}</strong>
              {!user.is_premium && <Link href="/pricing" className="text-sm font-semibold text-navy">প্রিমিয়াম নিন →</Link>}
            </div>
            <ExamSelect />
          </aside>
        }
      >
        {tab === 0 && (
          <>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {stats.map(([t, v, n]) => (
                <div key={t} className="flex flex-col gap-0.5 rounded-[20px] border border-line bg-surface p-4">
                  <span className="text-sm text-muted">{t}</span>
                  <strong className="font-display text-3xl">{v}</strong>
                  <span className="text-xs text-muted">{n}</span>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="flex flex-col gap-2 rounded-[20px] bg-brand-soft p-5">
                <span className="text-sm font-bold text-brand">পরের লাইভ পরীক্ষা</span>
                {live ? (
                  <>
                    <strong className="text-lg leading-snug">{live.title}</strong>
                    <span className="text-sm text-muted">{fmtDate(live.starts_at)} · {examMeta(live)}</span>
                    <Link href={`/exams/${live.id}`} className={`${btn.primary} self-start`}>বিস্তারিত দেখুন</Link>
                  </>
                ) : (
                  <span className="text-[15px] text-muted">এখন কোনো লাইভ পরীক্ষা নেই।</span>
                )}
              </div>
              <div className="flex flex-col gap-2 rounded-[20px] border border-line bg-surface p-5">
                <span className="text-sm font-bold text-navy">পড়া চালিয়ে যান</span>
                <strong className="text-lg">{track.name}</strong>
                <span className="text-sm text-muted">সেভ করা প্রশ্ন: {bn(saved.list.length)}টি</span>
                <div className="flex flex-wrap gap-2">
                  <Link href="/questions" className={btn.navy}>প্রশ্ন ব্যাংক</Link>
                  <Link href="/exams" className={btn.ghost}>মডেল টেস্ট</Link>
                </div>
              </div>
            </div>
          </>
        )}

        {tab === 1 &&
          (attempts === null ? (
            <Skeleton rows={2} />
          ) : attempts.length === 0 ? (
            <Empty title="এখনো কোনো টেস্ট দেননি" action={<Link href="/exams" className={btn.primary}>নতুন টেস্ট দিন</Link>} />
          ) : (
            <div className="overflow-x-auto rounded-[20px] border border-line bg-surface">
              <table className="w-full min-w-[560px] border-collapse text-left text-[15px]">
                <caption className="sr-only">আপনার দেওয়া টেস্টের ফলাফল</caption>
                <thead>
                  <tr className="border-b border-line text-sm text-muted">
                    <th className="px-4 py-3">পরীক্ষা</th>
                    <th className="px-4 py-3">তারিখ</th>
                    <th className="px-4 py-3">নম্বর</th>
                    <th className="px-4 py-3">অবস্থা</th>
                  </tr>
                </thead>
                <tbody>
                  {attempts.map((a) => (
                    <tr key={a.attempt_id} className="border-b border-line last:border-0">
                      <td className="px-4 py-3 font-semibold">
                        <Link href={`/exams/${a.exam.id}`} className="text-ink">{a.exam.title}</Link>
                      </td>
                      <td className="px-4 py-3 text-muted">{fmtDate(a.submitted_at ?? a.started_at, false)}</td>
                      <td className="px-4 py-3">{a.score !== null ? `${bn(a.score)} / ${bn(a.total_marks)}` : "—"}</td>
                      <td className="px-4 py-3 text-sm">{a.status === "in_progress" ? "চলছে" : a.score === null ? "ফল প্রকাশের অপেক্ষায়" : "জমা হয়েছে"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}

        {tab === 2 &&
          (saved.list.length === 0 ? (
            <Empty title="এখনো কোনো প্রশ্ন সেভ করেননি" sub="প্রশ্ন ব্যাংকে কোনো প্রশ্নের নিচে “সেভ করুন” চাপলে এখানে জমা হবে।" action={<Link href="/questions" className={btn.navy}>প্রশ্ন ব্যাংক</Link>} />
          ) : (
            <>
              <span className="text-sm text-muted">{bn(saved.list.length)}টি প্রশ্ন সেভ করা (এই ব্রাউজারে)</span>
              {saved.list.map((q) => {
                const right = q.options.find((o) => o.key === q.correct);
                return (
                  <article key={q.id} className="flex flex-col gap-2 rounded-[20px] border border-line bg-surface p-5">
                    <div className="flex flex-wrap gap-2 text-[13px] text-muted">
                      {q.subject && <span className="rounded-md bg-navy-soft px-2 py-0.5 text-navy">{q.subject.name}</span>}
                      {!!q.asked_in?.length && <span>এসেছে: {q.asked_in.map((a) => a.label).join(", ")}</span>}
                    </div>
                    <Html html={q.text} className="font-semibold leading-relaxed" />
                    {right && (
                      <span className="text-[15px] text-ok">
                        উত্তর: {right.key}) <Html html={right.text} className="inline" />
                      </span>
                    )}
                    <button type="button" onClick={() => saved.remove(q.id)} className="self-start text-sm font-semibold text-brand">
                      সেভ থেকে সরান
                    </button>
                  </article>
                );
              })}
            </>
          ))}

        {tab === 3 &&
          (notes === null ? (
            <Skeleton rows={2} />
          ) : notes.length === 0 ? (
            <Empty title="কোনো নোটিফিকেশন নেই" />
          ) : (
            <>
              <button type="button" onClick={() => api("notifications/read-all", { method: "POST" }).then(() => setNotes(notes.map((n) => ({ ...n, read: true }))))} className={`${btn.ghost} self-end`}>
                সব পড়া হয়েছে
              </button>
              {notes.map((n) => (
                <article key={n.id} className={`flex flex-col gap-1 rounded-[20px] border p-4 ${n.read ? "border-line bg-surface" : "border-navy bg-navy-soft"}`}>
                  <strong>{n.title}</strong>
                  <span className="text-[15px] text-muted">{n.body}</span>
                  <span className="text-xs text-muted">{fmtDate(n.created_at)}</span>
                </article>
              ))}
            </>
          ))}

        {tab === 4 && (
          <Profile
            onSaved={refresh}
            onLogout={async () => {
              await signOut();
              router.push("/");
            }}
          />
        )}
      </PageBody>
    </>
  );
}

function Profile({ onSaved, onLogout }: { onSaved: () => Promise<void>; onLogout: () => void }) {
  const { user } = useAuth();
  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [cur, setCur] = useState("");
  const [pw, setPw] = useState("");
  const [msg, setMsg] = useState<{ text: string; ok?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async (fn: () => Promise<unknown>, ok: string) => {
    setBusy(true);
    setMsg(null);
    try {
      await fn();
      setMsg({ text: ok, ok: true });
      await onSaved();
    } catch (e) {
      setMsg({ text: errorText(e) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(() => api("me", { method: "PUT", body: { name, phone: phone || null } }), "প্রোফাইল সেভ হয়েছে।");
        }}
        className="flex flex-col gap-4 rounded-[20px] border border-line bg-surface p-5"
      >
        <h2 className="text-xl font-bold">প্রোফাইল</h2>
        <Field id="pf-name" label="নাম" value={name} onChange={setName} autoComplete="name" />
        <Field id="pf-phone" label="মোবাইল নম্বর (ঐচ্ছিক)" value={phone} onChange={setPhone} autoComplete="tel" hint="01XXXXXXXXX, পেমেন্টের জন্য" />
        <button type="submit" disabled={busy} className={`${btn.navy} self-start`}>সেভ করুন</button>
      </form>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(() => api("me/password", { method: "POST", body: user?.has_password ? { current_password: cur, password: pw } : { password: pw } }), "পাসওয়ার্ড বদলানো হয়েছে।");
        }}
        className="flex flex-col gap-4 rounded-[20px] border border-line bg-surface p-5"
      >
        <h2 className="text-xl font-bold">{user?.has_password ? "পাসওয়ার্ড বদলান" : "পাসওয়ার্ড সেট করুন"}</h2>
        {user?.has_password && <Field id="pf-cur" label="এখনকার পাসওয়ার্ড" type="password" value={cur} onChange={setCur} autoComplete="current-password" />}
        <Field id="pf-pw" label="নতুন পাসওয়ার্ড" type="password" value={pw} onChange={setPw} autoComplete="new-password" hint="কমপক্ষে ৮ অক্ষর" />
        <button type="submit" disabled={busy || pw.length < 8} className={`${btn.navy} self-start`}>সেভ করুন</button>
      </form>
      <Msg text={msg?.text ?? null} ok={msg?.ok} />
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onLogout} className={btn.ghost}>লগআউট</button>
        <Link href="/delete-account" className="inline-flex h-11 items-center px-3 font-semibold text-brand">অ্যাকাউন্ট ডিলিট</Link>
      </div>
    </div>
  );
}
