"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Avatar, Pill } from "@/components/account/shared";
import type { StaticPageLink } from "@/components/account/types";
import { useAuth } from "@/components/auth/AuthProvider";
import { fmtDate } from "@/components/exam/ExamCardView";
import { THEME_KEY } from "@/components/layout/ThemeToggle";
import { useActiveTrack } from "@/components/track/TrackProvider";
import { Icon, tone, type IconName } from "@/components/ui/Icon";
import { btn, ExamSelect, PageHead, useInShell } from "@/components/ui/kit";
import { bn } from "@/lib/bn";
import { api } from "@/lib/client";

type Row = [IconName, string, string];

const QUICK: Row[] = [
  ["chart", "আমার ফলাফল", "/account/attempts"],
  ["bookmark", "বুকমার্ক", "/bookmarks"],
  ["redo", "ভুলগুলো", "/mistakes"],
  ["bell", "নোটিফিকেশন", "/notifications"],
  ["calendar", "প্ল্যানার", "/tools/planner"],
  ["cards", "ফ্ল্যাশকার্ড", "/tools/flashcards"],
  ["star", "পয়েন্ট", "/account/points"],
  ["upload", "প্রশ্ন পাঠান", "/account/submit"],
];

const GROUPS: [string, Row[]][] = [
  [
    "পড়াশোনা",
    [
      ["book", "প্রশ্ন ব্যাংক", "/questions"],
      ["file", "বিগত সালের প্রশ্ন", "/past-exams"],
      ["layers", "সিলেবাস ও প্রশ্ন বিশ্লেষণ", "/syllabus"],
      ["target", "অনুশীলন", "/practice"],
      ["eye", "রিভিশন (রিভিউ)", "/review"],
      ["bookmark", "বুকমার্ক", "/bookmarks"],
      ["redo", "ভুলগুলো", "/mistakes"],
    ],
  ],
  [
    "পরীক্ষা",
    [
      ["clock", "মডেল টেস্ট", "/exams"],
      ["live", "লাইভ পরীক্ষা", "/live-exams"],
      ["omr", "OMR প্র্যাকটিস", "/omr"],
      ["bolt", "কুইজ ব্যাটল", "/battle"],
      ["chat", "পরীক্ষার পর সমাধান ও আলোচনা", "/discussion"],
      ["chart", "আমার পরীক্ষা ও ফলাফল", "/account/attempts"],
    ],
  ],
  [
    "চাকরি",
    [
      ["job", "আমার চাকরি (ফলো করা সার্কুলার)", "/jobs"],
      ["bell", "চাকরির সার্কুলার", "/circulars"],
      ["image", "ছবি ও স্বাক্ষর রিসাইজ", "/tools/photo"],
      ["money", "বেতন ক্যালকুলেটর", "/salary"],
    ],
  ],
  [
    "টুলস",
    [
      ["tool", "সব টুলস", "/tools"],
      ["calendar", "স্টাডি প্ল্যানার", "/tools/planner"],
      ["cards", "ফ্ল্যাশকার্ড", "/tools/flashcards"],
      ["chart", "দুর্বল বিষয়", "/tools/weak"],
      ["keyboard", "টাইপিং টেস্ট", "/tools/typing"],
    ],
  ],
  [
    "কমিউনিটি",
    [
      ["upload", "প্রশ্ন পাঠান", "/account/submit"],
      ["file", "আমার পাঠানো প্রশ্ন", "/account/submissions"],
      ["gift", "পয়েন্ট ও রেফারেল", "/account/points"],
    ],
  ],
  [
    "অ্যাকাউন্ট",
    [
      ["user", "প্রোফাইল ও যোগ্যতার তথ্য", "/account/profile"],
      ["receipt", "প্যাকেজ ও পেমেন্ট", "/account/subscriptions"],
      ["star", "প্রিমিয়াম প্ল্যান", "/pricing"],
      ["bell", "নোটিফিকেশন", "/notifications"],
      ["grid", "ড্যাশবোর্ড", "/dashboard"],
    ],
  ],
];

const PAGE_ICON: Record<string, IconName> = { about: "office", privacy: "shield", terms: "file", refund: "money", contact: "chat", faq: "chat" };
function pageIcon(p: StaticPageLink): IconName {
  const k = Object.keys(PAGE_ICON).find((x) => p.slug.includes(x) || (p.icon ?? "").includes(x));
  return k ? PAGE_ICON[k] : "file";
}

function MenuRow({ icon, title, href, i }: { icon: IconName; title: string; href: string; i: number }) {
  return (
    <Link href={href} className="flex items-center gap-3 px-4 py-3 text-ink transition hover:bg-bg">
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tone(i)}`}>
        <Icon name={icon} size={19} />
      </span>
      <span className="flex-1 text-[15px] font-semibold">{title}</span>
      <Icon name="chevRight" size={18} className="text-muted" />
    </Link>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col gap-2">
      <h2 className="px-1 text-[13px] font-extrabold tracking-wide text-muted">{title}</h2>
      <div className="flex flex-col divide-y divide-line overflow-hidden rounded-[20px] border border-line bg-surface">{children}</div>
    </section>
  );
}

type Mode = "light" | "dark" | "auto";
function ThemePicker() {
  const [mode, setMode] = useState<Mode>("auto");
  useEffect(() => {
    let t: string | null = null;
    try {
      t = localStorage.getItem(THEME_KEY);
    } catch {
      /* ignore */
    }
    setMode(t === "dark" || t === "light" ? t : "auto");
  }, []);
  const set = (m: Mode) => {
    setMode(m);
    try {
      if (m === "auto") localStorage.removeItem(THEME_KEY);
      else localStorage.setItem(THEME_KEY, m);
    } catch {
      /* ignore */
    }
    const dark = m === "dark" || (m === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.classList.toggle("dark", dark);
  };
  return (
    <div className="flex flex-col gap-3 px-4 py-4">
      <div className="flex items-center gap-3">
        <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tone(4)}`}>
          <Icon name="moon" size={19} />
        </span>
        <span className="text-[15px] font-semibold">থিম</span>
      </div>
      <div role="radiogroup" aria-label="থিম" className="grid grid-cols-3 gap-1 rounded-xl bg-bg p-1">
        {(
          [
            ["light", "লাইট"],
            ["dark", "ডার্ক"],
            ["auto", "অটো"],
          ] as [Mode, string][]
        ).map(([k, l]) => (
          <button key={k} type="button" role="radio" aria-checked={mode === k} onClick={() => set(k)} className={`h-10 rounded-lg text-sm font-semibold ${mode === k ? "bg-surface text-navy shadow-card" : "text-muted"}`}>
            {l}
          </button>
        ))}
      </div>
    </div>
  );
}

export function AccountView() {
  const { user, ready, signOut } = useAuth();
  const track = useActiveTrack();
  const router = useRouter();
  const [pages, setPages] = useState<StaticPageLink[]>([]);
  const inShell = useInShell();

  useEffect(() => {
    api<StaticPageLink[]>("pages")
      .then(setPages)
      .catch(() => setPages([]));
  }, []);

  const logout = async () => {
    if (!confirm("লগ আউট করবেন? আপনার পড়ার অগ্রগতি এই ব্রাউজারে থেকে যাবে।")) return;
    await signOut();
    router.push("/");
  };

  const share = async () => {
    const text = `চাকরির প্রস্তুতির জন্য ABC Question Bank ব্যবহার করে দেখুন।${user?.referral_code ? ` রেফারেল কোড: ${user.referral_code}` : ""}`;
    const url = `${location.origin}/register${user?.referral_code ? `?ref=${encodeURIComponent(user.referral_code)}` : ""}`;
    if (navigator.share) navigator.share({ text, url }).catch(() => {});
    else router.push("/account/points");
  };

  return (
    <div className={inShell ? "flex w-full flex-col gap-6" : "mx-auto flex w-full max-w-[1200px] flex-col gap-6 px-6 pb-18 pt-7"}>
      {inShell ? (
        <PageHead
          icon="tool"
          title="সেটিংস ও আরও"
          sub="প্ল্যান, প্রস্তুতির ট্র্যাক, থিম আর সাইটের সব পাতা।"
          action={
            <button type="button" onClick={share} className={btn.ghost}>
              <Icon name="share" size={18} /> বন্ধুদের সাথে শেয়ার
            </button>
          }
        />
      ) : (
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-[30px] font-bold leading-tight md:text-[38px]">অ্যাকাউন্ট</h1>
          <p className="text-muted">প্রোফাইল, প্ল্যান আর সাইটের সব পাতা এক জায়গায়।</p>
        </div>
        <button type="button" onClick={share} className={btn.ghost}>
          <Icon name="share" size={18} /> বন্ধুদের সাথে শেয়ার
        </button>
      </div>
      )}

      <div className={`flex flex-col gap-6 ${inShell ? "2xl:flex-row 2xl:items-start" : "lg:flex-row lg:items-start"}`}>
        {/* left: who, plan, track */}
        <div className={`flex flex-col gap-4 ${inShell ? "2xl:w-[340px] 2xl:shrink-0" : "lg:sticky lg:top-24 lg:w-[360px] lg:shrink-0"}`}>
          {!ready ? (
            <div className="h-56 animate-pulse rounded-[24px] border border-line bg-surface" />
          ) : user ? (
            <Link href="/account/profile" className={`relative flex-col gap-5 overflow-hidden rounded-[24px] bg-deep p-6 text-white hover:text-white ${inShell ? "flex lg:hidden" : "flex"}`}>
              <div aria-hidden="true" className="absolute -right-24 -top-28 h-[280px] w-[280px] rounded-full bg-[radial-gradient(circle,rgba(76,150,220,.45),transparent_65%)]" />
              <div className="relative flex items-center gap-4">
                <Avatar src={user.avatar} name={user.name} size={64} className="border-2 border-white/80" />
                <div className="flex min-w-0 flex-1 flex-col">
                  <strong className="truncate text-xl">{user.name}</strong>
                  <span className="truncate text-sm text-[#C9D8EA]">{user.email}</span>
                  <span className="mt-1.5">{user.is_premium ? <Pill tone="amber">প্রিমিয়াম সদস্য</Pill> : <Pill tone="ok">ফ্রি সদস্য</Pill>}</span>
                </div>
                <Icon name="chevRight" size={20} className="text-[#C9D8EA]" />
              </div>
              <div className="relative grid grid-cols-2 gap-2 border-t border-white/15 pt-4 text-center">
                <div className="flex flex-col">
                  <strong className="font-display text-2xl text-[#FFC56B]">{bn(user.points)}</strong>
                  <span className="text-xs text-[#C9D8EA]">পয়েন্ট</span>
                </div>
                <div className="flex flex-col">
                  <strong className="font-display text-2xl">{user.referral_code ?? "—"}</strong>
                  <span className="text-xs text-[#C9D8EA]">রেফারেল কোড</span>
                </div>
              </div>
            </Link>
          ) : (
            <div className="flex flex-col gap-4 rounded-[24px] border border-line bg-surface p-6">
              <div className="flex items-center gap-4">
                <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-navy-soft text-navy">
                  <Icon name="user" size={30} />
                </span>
                <div className="flex flex-col">
                  <strong className="text-lg">গেস্ট হিসেবে ব্যবহার করছেন</strong>
                  <span className="text-sm text-muted">লগইন করলে প্রোগ্রেস, রেজাল্ট ও বুকমার্ক সেভ থাকবে।</span>
                </div>
              </div>
              <div className="flex gap-2">
                <Link href="/login?next=/account" className={`${btn.navy} flex-1`}>
                  লগইন
                </Link>
                <Link href="/register" className={`${btn.primary} flex-1`}>
                  ফ্রি অ্যাকাউন্ট
                </Link>
              </div>
            </div>
          )}

          {user && !user.email_verified && (
            <Link href="/account/profile" className="flex items-center gap-3 rounded-[20px] bg-amber-soft px-4 py-3.5 font-semibold text-amber hover:text-amber">
              <Icon name="mail" size={20} />
              <span className="flex-1">ই-মেইল যাচাই করা হয়নি · এখন করুন</span>
              <Icon name="chevRight" size={18} />
            </Link>
          )}

          {user && (
            <Link href={user.is_premium ? "/account/subscriptions" : "/pricing"} className="flex items-center gap-3 rounded-[20px] border border-line bg-surface p-4 text-ink hover:border-navy">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-soft text-amber">
                <Icon name="star" size={22} />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <strong>{user.is_premium ? "প্রিমিয়াম চালু আছে" : "প্রিমিয়াম নিন"}</strong>
                <span className="text-[13px] text-muted">
                  {user.subscriptions.length ? user.subscriptions.map((s) => `${s.package} · ${fmtDate(s.ends_at, false)} পর্যন্ত`).join(" · ") : "বিজ্ঞাপন ছাড়া পড়া, অফলাইন ডাউনলোড আর বিস্তারিত রিপোর্ট"}
                </span>
              </span>
              <Icon name="chevRight" size={18} className="text-muted" />
            </Link>
          )}

          <div className="flex flex-col gap-2 rounded-[20px] border border-line bg-surface p-4">
            <span className="text-[13px] text-muted">প্রস্তুতির ট্র্যাক: <strong className="text-ink">{track.name}</strong></span>
            <ExamSelect />
          </div>
        </div>

        {/* right: quick grid + every page */}
        <div className="flex min-w-0 flex-1 flex-col gap-6">
          <nav aria-label="দ্রুত লিংক" className="grid grid-cols-4 gap-2 rounded-[24px] border border-line bg-surface p-3 sm:grid-cols-8">
            {QUICK.map(([icon, title, href], i) => (
              <Link key={href} href={href} className="flex flex-col items-center gap-2 rounded-2xl px-1 py-3 text-center text-ink transition hover:bg-bg">
                <span className={`relative flex h-12 w-12 items-center justify-center rounded-2xl ${tone(i)}`}>
                  <Icon name={icon} size={22} />
                  {href === "/account/points" && user && user.points > 0 && (
                    <span className="absolute -right-1.5 -top-1.5 rounded-full bg-red px-1.5 text-[10px] font-bold leading-4 text-white">{user.points > 999 ? "৯৯৯+" : bn(user.points)}</span>
                  )}
                </span>
                <span className="text-xs font-semibold leading-tight">{title}</span>
              </Link>
            ))}
          </nav>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            {GROUPS.map(([title, rows], g) => (
              <Group key={title} title={title}>
                {rows.map(([icon, t, href], i) => (
                  <MenuRow key={href + t} icon={icon} title={t} href={href} i={g + i} />
                ))}
              </Group>
            ))}

            <Group title="সেটিংস">
              <ThemePicker />
            </Group>

            <Group title="আরও">
              {pages.map((p, i) => (
                <MenuRow key={p.slug} icon={pageIcon(p)} title={p.title} href={`/${p.slug}`} i={i + 2} />
              ))}
              {user ? (
                <>
                  <button type="button" onClick={logout} className="flex items-center gap-3 px-4 py-3 text-left text-brand transition hover:bg-bg">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft">
                      <Icon name="logout" size={19} />
                    </span>
                    <span className="flex-1 text-[15px] font-semibold">লগ আউট</span>
                  </button>
                  <Link href="/delete-account" className="flex items-center gap-3 px-4 py-3 text-brand transition hover:bg-bg hover:text-brand">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft">
                      <Icon name="trash" size={19} />
                    </span>
                    <span className="flex-1 text-[15px] font-semibold">অ্যাকাউন্ট মুছে ফেলুন</span>
                  </Link>
                </>
              ) : (
                <MenuRow icon="user" title="লগইন করুন" href="/login?next=/account" i={0} />
              )}
            </Group>
          </div>
          <p className="text-center text-xs text-muted">ABC Question Bank · চাকরির প্রস্তুতি, এক জায়গায়</p>
        </div>
      </div>
    </div>
  );
}
