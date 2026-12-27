"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { examMeta, fmtDate } from "@/components/exam/ExamCardView";
import { TodayRoutine } from "@/components/exam/Routine";
import { useActiveTrack } from "@/components/track/TrackProvider";
import { AppPromo } from "@/components/ui/AppPromo";
import { Icon } from "@/components/ui/Icon";
import { btn, Chip, Empty, ErrorBox, ExamSelect, FilterAside, FilterBlock, LoginNote, PageBody, PageHead, Skeleton } from "@/components/ui/kit";
import { bn } from "@/lib/bn";
import { TabFromUrl } from "@/lib/url-sync";
import { api, apiPage } from "@/lib/client";
import type { ExamCard, Leaderboard } from "@/lib/types";

const WHEN = ["current", "upcoming", "ended"] as const;

function useCountdown(iso: string | null | undefined) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const ms = iso ? Math.max(0, new Date(iso).getTime() - now) : 0;
  const s = Math.floor(ms / 1000);
  return { done: ms === 0, parts: [["দিন", Math.floor(s / 86400)], ["ঘণ্টা", Math.floor((s % 86400) / 3600)], ["মিনিট", Math.floor((s % 3600) / 60)], ["সেকেন্ড", s % 60]] as [string, number][] };
}

function TodayCard({ e, onChange }: { e: ExamCard; onChange: () => void }) {
  const { user } = useAuth();
  const cd = useCountdown(e.starts_at);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const running = e.state === "running" || cd.done;

  const register = async () => {
    setBusy(true);
    setMsg(null);
    try {
      await api(`exams/${e.id}/register`, { method: "POST" });
      onChange();
    } catch (err) {
      setMsg((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 rounded-2xl bg-brand-soft p-6 md:p-7">
      <span className="flex items-center gap-1.5 self-start rounded-full bg-surface px-3 py-1 text-[13px] font-bold text-brand">
        <span className="h-2 w-2 rounded-full bg-brand" />
        {running ? "এখন চলছে" : "পরের লাইভ পরীক্ষা"}
      </span>
      <h2 className="font-display text-2xl font-bold leading-snug md:text-3xl">{e.title}</h2>
      <span className="text-[15px] text-muted">
        {fmtDate(e.starts_at)}, {examMeta(e)}, মেরিট লিস্টসহ
      </span>
      {!running && (
        <div className="flex gap-2" role="timer" aria-label="শুরু হতে বাকি">
          {cd.parts.map(([t, v]) => (
            <div key={t} className="flex-1 rounded-xl bg-surface py-2.5 text-center">
              <strong className="block font-display text-[26px]">{bn(String(v).padStart(2, "0"))}</strong>
              <span className="text-xs text-muted">{t}</span>
            </div>
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {!user ? (
          <Link href="/login?next=/live-exams" className={btn.primary}>
            রেজিস্টার করতে লগইন করুন
          </Link>
        ) : e.registration_required && !e.me?.registered && !running ? (
          <button type="button" onClick={register} disabled={busy} className={btn.primary}>
            রেজিস্টার করুন
          </button>
        ) : (
          <Link href={`/exams/${e.id}`} className={btn.primary}>
            {running ? "পরীক্ষা দিন" : "বিস্তারিত দেখুন"}
          </Link>
        )}
        {e.me?.registered && <span className="font-semibold text-ok">রেজিস্ট্রেশন হয়েছে, শুরুর আগে রিমাইন্ডার পাবেন</span>}
        {msg && <span className="text-sm font-semibold text-brand">{msg}</span>}
      </div>
    </div>
  );
}

export function LiveExamsView() {
  const track = useActiveTrack();
  const { user } = useAuth();
  const [tab, setTab] = useState(0);
  const [list, setList] = useState<ExamCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pastId, setPastId] = useState<number | null>(null);
  const [board, setBoard] = useState<Leaderboard | null>(null);

  const req = useRef(0); // only the newest answer counts (quick tab changes)
  const load = useCallback(async () => {
    const n = ++req.current;
    setLoading(true);
    setError(null);
    try {
      const res = await apiPage<ExamCard>("exams", { query: { mode: "live", when: WHEN[tab], track_id: track.id, per_page: 30 } });
      if (n !== req.current) return;
      setList(res.data);
      if (tab === 2) setPastId(res.data[0]?.id ?? null);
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
    setBoard(null);
    if (tab !== 2 || !pastId) return;
    api<Leaderboard>(`exams/${pastId}/leaderboard`).then(setBoard).catch(() => setBoard(null));
  }, [tab, pastId]);

  const past = list.find((e) => e.id === pastId);
  const today = list[0];
  const rest = tab === 0 ? list.slice(1) : list;

  return (
    <>
      <TabFromUrl n={3} onTab={setTab} />
      <PageHead
        icon="live"
        title="লাইভ পরীক্ষা"
        sub="নির্দিষ্ট সময়ে সবাই একসাথে পরীক্ষা, শেষ হওয়ার পরপরই মেধাতালিকা।"
        action={
          <Link href="/routine" className={btn.outline}>
            <Icon name="calendar" size={16} />
            রুটিন দেখুন
          </Link>
        }
        tabs={["আজকের", "আসন্ন", "শেষ ও মেধাতালিকা"]}
        tab={tab}
        onTab={setTab}
      />
      <PageBody
        aside={
          <FilterAside>
            <ExamSelect />
            <FilterBlock title="লাইভ পরীক্ষার নিয়ম">
              <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm leading-relaxed text-muted">
                <li>নির্দিষ্ট সময়ে সবাই একসাথে পরীক্ষা দেয়</li>
                <li>পরীক্ষা চলার সময় ট্যাব বা উইন্ডো বদলালে সতর্কতা আসবে, ৩ বার বদলালে খাতা জমা হয়ে যাবে</li>
                <li>ভুল উত্তরে নেগেটিভ নম্বর কাটা যায়</li>
                <li>শেষ হওয়ার পরপরই মেধাতালিকা</li>
              </ul>
            </FilterBlock>
            {!user && <LoginNote text="লাইভ পরীক্ষায় অংশ নিতে আর মেধাতালিকায় নিজের অবস্থান দেখতে লগইন লাগবে।" />}
          </FilterAside>
        }
      >
        <AppPromo kind="live" />
        {tab === 0 && <TodayRoutine trackId={track.id} />}
        {error && <ErrorBox text={error} onRetry={load} />}
        {loading && <Skeleton rows={2} />}

        {!loading && tab === 0 && today && <TodayCard e={today} onChange={load} />}

        {!loading && tab < 2 && rest.length > 0 && (
          <div className="flex flex-col gap-3">
            {tab === 0 && <h2 className="text-xl font-bold">এরপরের পরীক্ষাগুলো</h2>}
            {rest.map((e) => (
              <Link key={e.id} href={`/exams/${e.id}`} className="flex items-center gap-4 rounded-xl border border-line bg-surface p-4 hover:border-navy/40">
                <span className="flex w-[74px] shrink-0 flex-col items-center rounded-xl bg-navy-soft py-2 text-navy">
                  <strong className="text-sm">{fmtDate(e.starts_at, false)}</strong>
                  <span className="text-xs">{e.starts_at ? new Date(e.starts_at).toLocaleTimeString("bn-BD", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Dhaka" }) : ""}</span>
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <h3 className="text-base font-bold leading-snug text-ink">{e.title}</h3>
                  <span className="text-[13px] text-muted">{examMeta(e)}</span>
                </span>
                <span className="shrink-0 rounded-lg border border-navy px-3 py-1.5 text-sm font-semibold text-navy">{e.me?.registered ? "রেজিস্টার্ড" : "দেখুন"}</span>
              </Link>
            ))}
          </div>
        )}

        {!loading && tab === 2 && list.length > 0 && (
          <>
            <div className="flex flex-wrap gap-1.5">
              {list.slice(0, 12).map((e) => (
                <Chip key={e.id} on={e.id === pastId} onClick={() => setPastId(e.id)}>
                  {e.title}
                </Chip>
              ))}
            </div>
            {past && (
              <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-5">
                <h2 className="text-xl font-bold">{past.title}</h2>
                <span className="text-[13px] text-muted">
                  {fmtDate(past.starts_at)}, {board ? `${bn(board.participants)} জন পরীক্ষার্থী` : examMeta(past)}
                </span>
                {board && !board.published && <p className="text-[15px] text-muted">মেধাতালিকা এখনো প্রকাশ হয়নি।</p>}
                {board?.published && (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[480px] border-collapse text-left text-[15px]">
                      <caption className="sr-only">{past.title} এর মেধাতালিকা</caption>
                      <thead>
                        <tr className="border-b border-line text-sm text-muted">
                          <th className="py-2 pr-3">র‍্যাঙ্ক</th>
                          <th className="py-2 pr-3">পরীক্ষার্থী</th>
                          <th className="py-2 pr-3">নম্বর</th>
                          <th className="py-2">সময়</th>
                        </tr>
                      </thead>
                      <tbody>
                        {board.top.map((m) => (
                          <tr key={m.rank} className={`border-b border-line ${m.is_me ? "bg-navy-soft font-semibold" : ""}`}>
                            <td className="py-2.5 pr-3">{bn(m.rank)}</td>
                            <td className="py-2.5 pr-3">{m.name}</td>
                            <td className="py-2.5 pr-3">{bn(m.score)}</td>
                            <td className="py-2.5">{bn(Math.round(m.time_taken_seconds / 60))} মিনিট</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {board?.me && (
                  <p className="font-semibold text-navy">
                    আপনার অবস্থান: {bn(board.me.rank)}, নম্বর {bn(board.me.score)}
                  </p>
                )}
                {!user && (
                  <Link href="/login?next=/live-exams" className={`${btn.outline} self-start`}>
                    লগইন করে অবস্থান দেখুন
                  </Link>
                )}
              </div>
            )}
          </>
        )}

        {!loading && !error && list.length === 0 && (
          <Empty
            title={tab === 2 ? "এখনো কোনো লাইভ পরীক্ষা শেষ হয়নি" : "এখন কোনো লাইভ পরীক্ষা নেই"}
            sub="নতুন লাইভ পরীক্ষার রুটিন এলেই এখানে দেখাবে। ততক্ষণ মডেল টেস্ট দিন।"
            action={
              <Link href="/exams" className={btn.navy}>
                মডেল টেস্ট দিন
              </Link>
            }
          />
        )}
      </PageBody>
    </>
  );
}
