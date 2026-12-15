"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { card, Pill, timeLeft } from "@/components/account/shared";
import { JOB_STATUSES } from "@/components/account/types";
import { useAuth } from "@/components/auth/AuthProvider";
import { errorText } from "@/components/auth/AuthUi";
import { Icon } from "@/components/ui/Icon";
import { btn } from "@/components/ui/kit";
import { bn } from "@/lib/bn";
import { api } from "@/lib/client";

type Mine = {
  following: boolean;
  my_status: string | null;
  followers: number;
  next: { key: string; label: string; at: string } | null;
  eligibility: { status: string; reasons?: string[]; age?: { years: number; months: number; days: number } } | null;
};

/** Follow / unfollow, "আমার অবস্থা" and the next-date countdown on a circular page (needs the learner's token). */
export function CircularFollow({ slug, followers: initialFollowers }: { slug: string; followers: number }) {
  const { user, ready } = useAuth();
  const router = useRouter();
  const path = usePathname();
  const [m, setM] = useState<Mine | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok?: boolean } | null>(null);

  const load = useCallback(() => {
    api<Mine>(`circulars/${slug}`)
      .then(setM)
      .catch(() => {});
  }, [slug]);

  useEffect(() => {
    if (ready) load();
  }, [ready, user?.id, load]);

  const toggle = async () => {
    if (!user) return router.push(`/login?next=${encodeURIComponent(path)}`);
    setBusy(true);
    setMsg(null);
    const was = !!m?.following;
    try {
      await api(`circulars/${slug}/follow`, { method: was ? "DELETE" : "POST" });
      setMsg({ text: was ? "আনফলো করা হয়েছে।" : "ফলো করা হয়েছে। গুরুত্বপূর্ণ তারিখের আগে নোটিফিকেশন পাবেন।", ok: true });
      load();
    } catch (e) {
      setMsg({ text: errorText(e) });
    } finally {
      setBusy(false);
    }
  };

  const setStatus = async (status: string) => {
    setBusy(true);
    setMsg(null);
    try {
      await api(`circulars/${slug}/follow`, { method: "PATCH", body: { status } });
      setM((cur) => (cur ? { ...cur, my_status: status } : cur));
    } catch (e) {
      setMsg({ text: errorText(e) });
    } finally {
      setBusy(false);
    }
  };

  const following = !!m?.following;
  const followers = m?.followers ?? initialFollowers;
  const el = m?.eligibility?.status;

  return (
    <section aria-label="ফলো ও রিমাইন্ডার" className={`${card} flex flex-col gap-4`}>
      {m?.next && (
        <div className="flex items-center gap-2.5 rounded-xl bg-brand-soft px-4 py-3 font-semibold text-brand">
          <Icon name="clock" size={18} />
          {m.next.label} · {timeLeft(m.next.at)}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={toggle} disabled={busy || !ready} aria-pressed={following} className={following ? `${btn.ghost} border-ok bg-ok-soft text-ok` : btn.navy}>
          <Icon name="bell" size={18} /> {following ? "ফলো করছেন" : "ফলো করুন"}
        </button>
        {el === "eligible" && <Pill tone="ok">আপনি যোগ্য</Pill>}
        {el === "not_eligible" && <Pill tone="brand">যোগ্যতা মিলছে না</Pill>}
        {user && m && el !== "eligible" && el !== "not_eligible" && m.eligibility && (
          <Link href="/account/profile" className="text-sm font-semibold text-navy">
            যোগ্যতা যাচাইয়ে প্রোফাইলে তথ্য দিন →
          </Link>
        )}
        <span className="text-[13px] text-muted">
          {followers > 0 ? `${bn(followers)} জন ফলো করছেন · ` : ""}ফলো করলে শেষ দিন, এডমিট, পরীক্ষা আর ফলাফলের আগে মনে করিয়ে দেব।
        </span>
      </div>
      {m?.eligibility?.reasons && m.eligibility.reasons.length > 0 && (
        <ul className="flex flex-col gap-0.5 text-sm text-brand">
          {m.eligibility.reasons.map((r) => (
            <li key={r}>• {r}</li>
          ))}
        </ul>
      )}
      {following && (
        <div className="flex flex-col gap-2">
          <span className="text-sm font-bold">আমার অবস্থা</span>
          <div className="flex flex-wrap gap-1.5">
            {JOB_STATUSES.map(([k, l]) => (
              <button
                key={k}
                type="button"
                disabled={busy}
                aria-pressed={m?.my_status === k}
                onClick={() => setStatus(k)}
                className={`min-h-9 rounded-full border px-3 py-1.5 text-[13px] transition ${m?.my_status === k ? "border-navy bg-navy font-semibold text-surface" : "border-line bg-surface hover:border-navy"}`}
              >
                {l}
              </button>
            ))}
          </div>
          <Link href="/jobs" className="self-start text-sm font-semibold text-navy">
            আমার সব চাকরি →
          </Link>
        </div>
      )}
      {msg && (
        <p role={msg.ok ? "status" : "alert"} className={`text-sm ${msg.ok ? "text-ok" : "text-brand"}`}>
          {msg.text}
        </p>
      )}
    </section>
  );
}

const ITEMS: [string, string, string | null][] = [
  ["photo", "ছবি (৩০০×৩০০, ১০০KB পর্যন্ত)", "/tools/photo"],
  ["sign", "স্বাক্ষর (৩০০×৮০, ৬০KB পর্যন্ত)", "/tools/photo?kind=signature"],
  ["edu", "শিক্ষাগত তথ্য: রোল, রেজিস্ট্রেশন, পাসের সাল, ফল", null],
  ["nid", "জাতীয় পরিচয়পত্র / জন্মনিবন্ধন নম্বর", null],
  ["apply", "অনলাইনে ফরম পূরণ করে User ID সংরক্ষণ", null],
  ["fee", "টেলিটক প্রি-পেইড থেকে SMS পাঠিয়ে ফি জমা (নিয়ম সার্কুলারে)", null],
  ["admit", "এডমিট কার্ড ডাউনলোড ও প্রিন্ট", null],
];

/** The app's ApplyChecklist: what to get ready before applying, ticked per circular (kept in this browser). */
export function ApplyChecklist({ slug }: { slug: string }) {
  const key = `abc.apply_check.${slug}`;
  const [done, setDone] = useState<string[]>([]);

  useEffect(() => {
    try {
      setDone(JSON.parse(localStorage.getItem(key) ?? "[]"));
    } catch {
      setDone([]);
    }
  }, [key]);

  const toggle = (k: string) => {
    const next = done.includes(k) ? done.filter((x) => x !== k) : [...done, k];
    setDone(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  const n = ITEMS.filter(([k]) => done.includes(k)).length;
  return (
    <section aria-label="আবেদনের চেকলিস্ট" className={`${card} flex flex-col gap-3`}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-bold">আবেদনের চেকলিস্ট</h2>
        <span className="text-sm font-bold text-muted">
          {bn(n)}/{bn(ITEMS.length)}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-bg">
        <div className="h-full rounded-full bg-ok transition-all" style={{ width: `${(n / ITEMS.length) * 100}%` }} />
      </div>
      <ul className="flex flex-col">
        {ITEMS.map(([k, text, href]) => {
          const on = done.includes(k);
          return (
            <li key={k} className="flex items-center gap-3 border-b border-line py-2 last:border-0">
              <label className="flex flex-1 cursor-pointer items-center gap-3">
                <input type="checkbox" checked={on} onChange={() => toggle(k)} className="h-5 w-5 shrink-0 accent-[#0F7A3D]" />
                <span className={`text-[15px] ${on ? "text-muted line-through" : ""}`}>{text}</span>
              </label>
              {href && (
                <Link href={href} className="shrink-0 text-sm font-semibold text-navy">
                  বানান
                </Link>
              )}
            </li>
          );
        })}
      </ul>
      <span className="text-[13px] text-muted">টিক চিহ্ন এই ব্রাউজারে সেভ থাকে।</span>
    </section>
  );
}
