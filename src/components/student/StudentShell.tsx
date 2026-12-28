"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Avatar } from "@/components/account/shared";
import { useAuth } from "@/components/auth/AuthProvider";
import { useProgress } from "@/components/study/ProgressProvider";
import { useActiveTrack } from "@/components/track/TrackProvider";
import { Icon, type IconName } from "@/components/ui/Icon";
import { ShellCtx } from "@/components/ui/kit";
import { bn } from "@/lib/bn";
import { api } from "@/lib/client";
import { useFreeMode } from "@/lib/config";
import { dueReviews, mistakes } from "@/lib/progress";

type Badge = "review" | "mistakes" | "unread";
type Item = { href: string; label: string; icon: IconName; badge?: Badge; also?: string[] };

/** The portal's menu. `also`: other paths that light the same item. */
export const STUDENT_NAV: { title: string; items: Item[] }[] = [
  { title: "", items: [{ href: "/dashboard", label: "ড্যাশবোর্ড", icon: "grid" }] },
  {
    title: "পড়াশোনা",
    items: [
      { href: "/review", label: "আজকের রিভিউ", icon: "redo", badge: "review" },
      { href: "/mistakes", label: "আমার ভুলগুলো", icon: "alert", badge: "mistakes" },
      { href: "/bookmarks", label: "বুকমার্ক", icon: "bookmark" },
    ],
  },
  {
    title: "পরীক্ষা ও চাকরি",
    items: [
      { href: "/account/attempts", label: "ফলাফল ও পরীক্ষা", icon: "chart" },
      { href: "/jobs", label: "আমার চাকরি", icon: "job" },
    ],
  },
  {
    title: "অ্যাকাউন্ট",
    items: [
      { href: "/notifications", label: "নোটিফিকেশন", icon: "bell", badge: "unread" },
      { href: "/account/subscriptions", label: "প্যাকেজ ও পেমেন্ট", icon: "receipt" },
      { href: "/account/points", label: "পয়েন্ট ও রেফারেল", icon: "gift" },
      { href: "/account/submissions", label: "পাঠানো প্রশ্ন", icon: "upload", also: ["/account/submit"] },
      { href: "/account/profile", label: "প্রোফাইল", icon: "user" },
      { href: "/account", label: "সেটিংস ও আরও", icon: "tool" },
    ],
  },
];

/** Public study pages, one click away from the portal. */
const SHORTCUTS: [string, string, IconName][] = [
  ["/questions", "প্রশ্ন ব্যাংক", "book"],
  ["/practice", "প্র্যাকটিস", "target"],
  ["/exams", "মডেল টেস্ট", "clock"],
  ["/live-exams", "লাইভ পরীক্ষা", "live"],
  ["/routine", "পরীক্ষার রুটিন", "calendar"],
  ["/syllabus", "সিলেবাস", "layers"],
  ["/tools", "টুলস", "tool"],
];

function isActive(pathname: string, it: Item) {
  const hit = (p: string) => (p === "/account" ? pathname === p : pathname === p || pathname.startsWith(p + "/"));
  return hit(it.href) || (it.also ?? []).some(hit);
}

/** Unread notifications for the badge; counts again on every page change and after mark-read. */
function useUnread() {
  const { user } = useAuth();
  const pathname = usePathname();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!user) return;
    let alive = true;
    const load = () =>
      api<{ count?: number; unread?: number } | number>("notifications/unread-count")
        .then((r) => alive && setN(typeof r === "number" ? r : (r.count ?? r.unread ?? 0)))
        .catch(() => {});
    load();
    window.addEventListener("abc:notifications", load);
    return () => {
      alive = false;
      window.removeEventListener("abc:notifications", load);
    };
  }, [user, pathname]);
  return user ? n : 0;
}

function Count({ n, tone }: { n: number; tone: "brand" | "amber" | "navy" }) {
  if (n <= 0) return null;
  const c = tone === "brand" ? "bg-red text-white" : tone === "amber" ? "bg-amber-soft text-amber" : "bg-navy-soft text-navy";
  return <span className={`ml-auto min-w-6 rounded-full px-1.5 text-center text-[11px] font-bold leading-5 ${c}`}>{n > 99 ? "৯৯+" : bn(n)}</span>;
}

/**
 * Student portal frame: a sticky sidebar on desktop (who, menu with live counts, upgrade) and a
 * scrolling menu strip on phones. Pages inside read ShellCtx and drop their own page frame.
 */
export function StudentShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, ready, signOut } = useAuth();
  const { progress } = useProgress();
  const track = useActiveTrack();
  const unread = useUnread();
  const freeMode = useFreeMode();
  const strip = useRef<HTMLDivElement>(null);

  const counts: Record<Badge, number> = { review: dueReviews(progress).length, mistakes: mistakes(progress).length, unread };
  const tones: Record<Badge, "brand" | "amber" | "navy"> = { review: "amber", mistakes: "navy", unread: "brand" };
  const flat = STUDENT_NAV.flatMap((g) => g.items);

  // Keep the open item in view in the phone strip.
  useEffect(() => {
    strip.current?.querySelector<HTMLElement>("[aria-current=page]")?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [pathname]);

  const logout = async () => {
    await signOut();
    router.push("/");
  };

  return (
    <ShellCtx.Provider value={true}>
      {/* phones / tablets: the menu as a strip under the site header */}
      <div className="sticky top-[66px] z-20 border-b border-line bg-surface/95 backdrop-blur lg:hidden">
        <div ref={strip} className="mx-auto flex max-w-[1360px] gap-1.5 overflow-x-auto px-4 py-2.5 [scrollbar-width:none]">
          {flat.map((it) => {
            const on = isActive(pathname, it);
            const n = it.badge ? counts[it.badge] : 0;
            return (
              <Link
                key={it.href}
                href={it.href}
                aria-current={on ? "page" : undefined}
                className={`flex h-10 shrink-0 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold ${on ? "bg-navy text-surface hover:text-surface" : "border border-line bg-bg text-ink"}`}
              >
                <Icon name={it.icon} size={16} />
                {it.label}
                {n > 0 && <span className={`rounded-full px-1.5 text-[11px] leading-5 ${on ? "bg-white/20" : "bg-red text-white"}`}>{bn(n > 99 ? "99+" : n)}</span>}
              </Link>
            );
          })}
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-[1360px] gap-7 px-4 pb-18 pt-6 sm:px-6">
        <aside aria-label="স্টুডেন্ট মেনু" className="sticky top-[94px] hidden max-h-[calc(100vh-110px)] w-[264px] shrink-0 flex-col gap-4 self-start overflow-y-auto pb-2 [scrollbar-width:thin] lg:flex [&>*]:shrink-0">
          {/* who */}
          {!ready ? (
            <div className="h-[132px] animate-pulse rounded-2xl border border-line bg-surface" />
          ) : user ? (
            <div className="relative overflow-hidden rounded-2xl bg-deep p-4 text-white">
              <div aria-hidden="true" className="absolute -right-16 -top-20 h-44 w-44 rounded-full bg-[radial-gradient(circle,rgba(76,150,220,.5),transparent_65%)]" />
              <div className="relative flex items-center gap-3">
                <Avatar src={user.avatar} name={user.name} size={46} className="border-2 border-white/70" />
                <div className="flex min-w-0 flex-col">
                  <strong className="truncate text-[15px]">{user.name}</strong>
                  <span className="flex min-w-0 items-center gap-1.5 text-xs text-[#C9D8EA]">
                    <span className="truncate">{track.chosen ? track.name : "পরীক্ষা বাছাই করেননি"}</span>
                    <Link href="/#pick" aria-label="প্রস্তুতির পরীক্ষা বদলান" className="shrink-0 font-semibold text-white underline underline-offset-2 hover:text-white">
                      {track.chosen ? "বদলান" : "বাছাই করুন"}
                    </Link>
                  </span>
                </div>
              </div>
              <div className="relative mt-3.5 flex items-center justify-between gap-2 border-t border-white/15 pt-3 text-xs">
                <span className={`rounded-full px-2.5 py-1 font-bold ${user.is_premium ? "bg-[#FFC56B] text-deep" : "bg-white/12 text-white"}`}>{user.is_premium ? "প্রিমিয়াম" : freeMode ? "সব ফিচার ফ্রি" : "ফ্রি প্ল্যান"}</span>
                <span className="flex items-center gap-1 text-[#C9D8EA]">
                  <Icon name="star" size={13} className="text-[#FFC56B]" />
                  {bn(user.points)} পয়েন্ট
                </span>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4">
              <strong className="text-[15px]">গেস্ট হিসেবে আছেন</strong>
              <span className="text-[13px] leading-relaxed text-muted">লগইন করলে ফলাফল, অগ্রগতি আর বুকমার্ক অ্যাপ ও ওয়েবে একসাথে থাকবে।</span>
              <Link href={`/login?next=${encodeURIComponent(pathname)}`} className="inline-flex h-10 items-center justify-center rounded-xl bg-navy text-sm font-semibold text-surface hover:text-surface">
                লগইন করুন
              </Link>
            </div>
          )}

          {/* menu */}
          <nav className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-2.5">
            {STUDENT_NAV.map((g) => (
              <div key={g.title || "home"} className="flex flex-col gap-0.5">
                {g.title && <span className="px-3 pb-1 pt-1.5 text-[11.5px] font-bold tracking-wide text-muted">{g.title}</span>}
                {g.items.map((it) => {
                  const on = isActive(pathname, it);
                  return (
                    <Link
                      key={it.href}
                      href={it.href}
                      aria-current={on ? "page" : undefined}
                      className={`group relative flex h-10 items-center gap-3 rounded-xl px-3 text-[14.5px] font-semibold transition ${
                        on ? "bg-navy-soft text-navy" : "text-ink hover:bg-bg hover:text-ink"
                      }`}
                    >
                      {on && <span aria-hidden="true" className="absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-red" />}
                      <Icon name={it.icon} size={18} className={on ? "text-navy" : "text-muted group-hover:text-ink"} />
                      {it.label}
                      {it.badge && <Count n={counts[it.badge]} tone={tones[it.badge]} />}
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>

          {/* shortcuts to the public study pages */}
          <div className="flex flex-col gap-2 rounded-2xl border border-line bg-surface p-3">
            <span className="px-1 text-[11.5px] font-bold tracking-wide text-muted">দ্রুত যান</span>
            <div className="grid grid-cols-2 gap-1.5">
              {SHORTCUTS.map(([href, label, icon]) => (
                <Link key={href} href={href} className="flex h-9 items-center gap-1.5 rounded-lg bg-bg px-2 text-[13px] font-semibold text-ink hover:text-navy">
                  <Icon name={icon} size={14} className="text-muted" />
                  {label}
                </Link>
              ))}
            </div>
          </div>

          {user && !user.is_premium && !freeMode && (
            <Link href="/pricing" className="group relative flex flex-col gap-1.5 overflow-hidden rounded-2xl bg-gradient-to-br from-[#FFF4DB] to-[#FDEBEE] p-4 text-[#0b1b33] hover:text-[#0b1b33] dark:from-[#33270c] dark:to-[#3a1520] dark:text-ink">
              <span className="flex items-center gap-2 text-sm font-bold">
                <Icon name="star" size={16} className="text-[#C27C00]" />
                প্রিমিয়ামে আপগ্রেড
              </span>
              <span className="text-[12.5px] leading-relaxed opacity-80">বিজ্ঞাপন ছাড়া পড়া, সব মডেল টেস্ট আর বিস্তারিত রিপোর্ট।</span>
              <span className="mt-0.5 flex items-center gap-1 text-[13px] font-bold text-red">
                প্ল্যান দেখুন <Icon name="arrow" size={14} stroke={2.4} className="transition group-hover:translate-x-0.5" />
              </span>
            </Link>
          )}

          {user && (
            <button type="button" onClick={logout} className="flex h-10 items-center gap-2.5 rounded-xl px-3 text-[14px] font-semibold text-muted hover:bg-surface hover:text-brand">
              <Icon name="logout" size={18} />
              লগ আউট
            </button>
          )}
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">{children}</div>
      </div>
    </ShellCtx.Provider>
  );
}
