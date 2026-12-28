"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { NotificationBell } from "@/components/account/NotificationBell";
import { useAuth } from "@/components/auth/AuthProvider";
import { useMounted } from "@/lib/use-now";
import { useTrack } from "@/components/track/TrackProvider";
import { Icon, iconFromRemix, tone, type IconName } from "@/components/ui/Icon";
import { profileFor } from "@/data/profiles";
import { bn } from "@/lib/bn";
import { buildSections, type Section } from "@/lib/sections";
import { describe, label } from "@/lib/tracks";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";

/** Pages beyond the five sections (study tools, account), in the mobile menu. */
const QUICK: [string, string, IconName][] = [
  ["/practice", "প্র্যাকটিস", "target"],
  ["/syllabus", "সিলেবাস", "layers"],
  ["/bookmarks", "বুকমার্ক", "bookmark"],
  ["/mistakes", "ভুলগুলো", "alert"],
  ["/review", "রিভিউ", "redo"],
  ["/omr", "OMR প্র্যাকটিস", "omr"],
  ["/tools", "সব টুলস", "tool"],
  ["/jobs", "আমার চাকরি", "job"],
  ["/account", "অ্যাকাউন্ট", "user"],
];

/** Shown while the header (which reads the URL) streams in. */
export function HeaderShell() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface">
      <div className="mx-auto flex h-[70px] max-w-[1360px] items-center px-6">
        <Logo className="[&_img]:h-[42px] sm:[&_img]:h-[50px]" />
      </div>
    </header>
  );
}

export function Header() {
  const { groups, picked: stored, pick } = useTrack();
  const auth = useAuth();
  const mounted = useMounted();
  const picked = mounted ? stored : null; // matches the server HTML until hydrated
  const user = mounted ? auth.user : null; // matches the server HTML until hydrated
  const pathname = usePathname();
  const [menu, setMenu] = useState(-1); // open mega menu (desktop)
  const [mob, setMob] = useState(false); // mobile menu
  const [msec, setMsec] = useState(-1); // open section in the mobile menu
  const ref = useRef<HTMLElement>(null);

  const rootName = picked?.root.name;
  const trackCat = picked ? label(picked.root) : "আইটি জব";
  const trackName = picked ? picked.path[picked.path.length - 1] : "বাছাই করুন";
  const trackIcon = picked ? iconFromRemix(picked.root.icon) : "grid";
  const sections = buildSections(profileFor(rootName), trackCat);
  const closeAll = () => {
    setMenu(-1);
    setMob(false);
  };

  // Close on navigation, Escape and a click outside the header.
  useEffect(() => closeAll(), [pathname]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeAll();
    const onClick = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setMenu(-1);
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, []);

  const current = sections.findIndex((s) => pathname.startsWith(s.href));

  return (
    <header ref={ref} className="sticky top-0 z-30 border-b border-line bg-surface">
      <div className="mx-auto flex max-w-[1360px] items-center gap-4 px-6 py-2.5">
        <Logo className="[&_img]:h-[42px] sm:[&_img]:h-[50px]" />

        <Link
          href="/#pick"
          onClick={closeAll}
          aria-label={`প্রস্তুতি: ${trackName}. পরীক্ষা বদলাতে চাপুন`}
          className="hidden h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-bg pl-2 pr-2.5 text-sm min-[381px]:flex"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-navy-soft text-navy">
            <Icon name={trackIcon} size={14} />
          </span>
          <span className="hidden text-muted min-[1361px]:inline">প্রস্তুতি:</span>
          <strong className="max-w-[96px] truncate min-[1361px]:max-w-[150px]">{trackName}</strong>
          <Icon name="chevron" size={14} stroke={2.4} />
        </Link>

        <nav aria-label="মূল মেনু" className="hidden min-w-0 flex-1 justify-center gap-0.5 min-[1241px]:flex">
          {sections.map((s, i) => {
            const open = menu === i;
            return (
              <button
                key={s.name}
                type="button"
                aria-expanded={open}
                aria-controls="megamenu"
                onClick={() => {
                  setMenu(open ? -1 : i);
                  setMob(false);
                }}
                className={`flex h-11 items-center gap-1.5 whitespace-nowrap px-2 text-[15px] font-semibold min-[1361px]:px-3 ${
                  open
                    ? "rounded-xl bg-navy-soft text-navy"
                    : current === i
                      ? "rounded-t-xl text-navy shadow-[inset_0_-3px_0_var(--brand)]"
                      : "rounded-xl text-ink hover:text-navy"
                }`}
              >
                {s.name}
                <Icon name="chevron" size={14} stroke={2.4} className={`transition ${open ? "rotate-180" : ""}`} />
              </button>
            );
          })}
          <Link
            href="/tools"
            className={`flex h-11 items-center gap-1.5 whitespace-nowrap rounded-xl px-2 text-[15px] font-semibold min-[1361px]:px-3 ${
              pathname.startsWith("/tools") ? "text-navy shadow-[inset_0_-3px_0_var(--brand)]" : "text-ink hover:text-navy"
            }`}
          >
            টুলস
          </Link>
        </nav>

        <div className="hidden shrink-0 items-center gap-2 min-[1241px]:flex">
          <ThemeToggle />
          <NotificationBell />
          {user ? (
            <Link href="/dashboard" className="flex h-11 items-center gap-2 whitespace-nowrap rounded-xl border border-line px-2.5 font-semibold">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-navy-soft text-sm text-navy">{user.name.slice(0, 1)}</span>
              আমার ড্যাশবোর্ড
            </Link>
          ) : (
            <>
              <Link href="/login" className="flex h-11 items-center whitespace-nowrap rounded-xl px-3.5 font-semibold">
                লগইন
              </Link>
              <Link href="/register" className="flex h-11 items-center whitespace-nowrap rounded-xl bg-red px-4.5 font-semibold text-white hover:text-white">
                ফ্রি অ্যাকাউন্ট
              </Link>
            </>
          )}
        </div>

        <NotificationBell className="ml-auto min-[1241px]:hidden" />
        <button
          type="button"
          aria-expanded={mob}
          aria-controls="mobmenu"
          aria-label={mob ? "মেনু বন্ধ করুন" : "মেনু খুলুন"}
          onClick={() => {
            setMob(!mob);
            setMenu(-1);
          }}
          className={`${user ? "" : "ml-auto"} flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-xl border border-line bg-surface min-[1241px]:hidden`}
        >
          <Icon name={mob ? "close" : "menu"} size={22} stroke={2.2} />
        </button>
      </div>

      {menu >= 0 && (
        <MegaMenu
          key={menu}
          section={sections[menu]}
          index={menu}
          trackCat={trackCat}
          trackName={picked ? trackName : null}
          groups={groups}
          pickedRootId={picked?.root.id}
          onPick={pick} // stays open: after the exam the visitor goes on to the links of the section
          onClose={() => setMenu(-1)}
        />
      )}

      {mob && (
        <div
          id="mobmenu"
          className="absolute inset-x-0 top-full max-h-[calc(100vh-70px)] overflow-auto border-y border-line bg-surface shadow-[0_28px_56px_rgba(10,47,85,.22)] min-[1241px]:hidden"
        >
          <div className="flex flex-col gap-3 px-4.5 pb-5 pt-3.5">
            <div className="flex items-center gap-3 rounded-lg border border-line bg-bg px-3.5 py-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-navy-soft text-navy">
                <Icon name={trackIcon} size={18} />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-[13px] text-muted">আমার প্রস্তুতি</span>
                <strong className="text-[15px]">{trackName}</strong>
              </span>
              <Link href="/#pick" onClick={closeAll} className="flex h-10 shrink-0 items-center rounded-lg border border-navy px-3 text-sm font-semibold text-navy">
                {picked ? "বদলান" : "বাছাই করুন"}
              </Link>
            </div>
            <nav aria-label="মোবাইল মেনু" className="flex flex-col gap-1">
              {sections.map((s, i) => {
                const open = msec === i;
                return (
                  <div key={s.name} className={`rounded-lg border ${open ? "border-line bg-bg" : "border-transparent"}`}>
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() => setMsec(open ? -1 : i)}
                      className="flex min-h-[58px] w-full items-center gap-3 px-2.5 py-2 text-left"
                    >
                      <span className={`flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-lg ${tone(i)}`}>
                        <Icon name={s.icon} size={18} />
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col">
                        <strong className="text-base">{s.name}</strong>
                        <span className="text-xs leading-snug text-muted">{s.desc}</span>
                      </span>
                      <Icon name="chevron" size={18} stroke={2.4} className={`shrink-0 text-muted transition ${open ? "rotate-180" : ""}`} />
                    </button>
                    {open && (
                      <div className="flex flex-col gap-1 pb-3 pl-[58px] pr-2.5">
                        {s.ways.map(([t, sub, href]) => (
                          <Link key={t} href={href} onClick={closeAll} className="flex flex-col rounded-lg border border-line bg-surface px-3 py-2">
                            <strong className="text-sm">{t}</strong>
                            <span className="text-xs text-muted">{sub}</span>
                          </Link>
                        ))}
                        <span className="mt-1 text-xs text-muted">
                          ফিল্টার: {s.filters.join(", ")}, {trackCat} অনুযায়ী
                        </span>
                        <Link href={s.href} onClick={closeAll} className="mt-1 flex h-10 items-center self-start rounded-lg bg-navy px-3.5 text-sm font-semibold text-surface">
                          {s.name} পেজে যান
                        </Link>
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>
            <div className="flex flex-col gap-2 border-t border-line pt-3">
              <span className="px-1 text-[13px] font-bold tracking-wide text-muted">দ্রুত যান</span>
              <div className="grid grid-cols-2 gap-1.5 min-[480px]:grid-cols-3">
                {QUICK.map(([href, name, icon], i) => (
                  <Link key={href} href={href} onClick={closeAll} className="flex min-h-12 items-center gap-2 rounded-xl border border-line bg-bg px-2.5 py-2 text-sm font-semibold">
                    <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${tone(i)}`}>
                      <Icon name={icon} size={15} />
                    </span>
                    {name}
                  </Link>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap gap-2 border-t border-line pt-3">
              <ThemeToggle withLabel className="flex-[1_1_140px]" />
              {user ? (
                <Link href="/dashboard" onClick={closeAll} className="flex h-[46px] flex-[1_1_100%] items-center justify-center rounded-xl bg-navy font-semibold text-surface hover:text-surface">
                  আমার ড্যাশবোর্ড
                </Link>
              ) : (
                <>
                  <Link href="/login" onClick={closeAll} className="flex h-[46px] flex-[1_1_100px] items-center justify-center rounded-xl border border-line font-semibold">
                    লগইন
                  </Link>
                  <Link href="/register" onClick={closeAll} className="flex h-12 flex-[1_1_100%] items-center justify-center rounded-xl bg-red font-semibold text-white hover:text-white">
                    ফ্রি অ্যাকাউন্ট খুলুন
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

function MegaMenu({
  section: s,
  index,
  trackCat,
  trackName,
  groups,
  pickedRootId,
  onPick,
  onClose,
}: {
  section: Section;
  index: number;
  trackCat: string;
  trackName: string | null;
  groups: ReturnType<typeof useTrack>["groups"];
  pickedRootId?: number;
  onPick: (id: number) => void;
  onClose: () => void;
}) {
  const crumbs = [s.name, trackCat, ...s.tail];
  // The exam is asked for once. After that the menu holds only its links, and the list opens on "পরীক্ষা বদলান".
  const [changing, setChanging] = useState(false);
  const choosing = !trackName || changing;
  const choose = (id: number) => {
    if (id !== pickedRootId) onPick(id); // the same exam again: keep the post picked inside it
    setChanging(false);
  };

  return (
    <div
      id="megamenu"
      role="region"
      aria-label={`${s.name} মেনু`}
      className="absolute inset-x-0 top-full hidden max-h-[calc(100vh-90px)] overflow-auto border-y border-line bg-surface shadow-[0_28px_56px_rgba(10,47,85,.22)] min-[1241px]:block"
    >
      <div className="container-x flex flex-wrap gap-x-9 gap-y-6 pb-5.5 pt-6.5">
        <div className="flex min-w-[220px] flex-[0_1_250px] flex-col gap-3">
          <span className={`flex h-12 w-12 items-center justify-center rounded-lg ${tone(index)}`}>
            <Icon name={s.icon} size={24} />
          </span>
          <strong className="font-display text-2xl leading-tight">{s.name}</strong>
          <span className="text-[15px] leading-relaxed text-muted">{s.desc}</span>
          <div className="mt-1 flex flex-col gap-1 rounded-lg border border-line bg-bg px-3.5 py-3 text-sm">
            <span className="text-muted">{trackName ? "এখন দেখাচ্ছে আপনার প্রস্তুতি অনুযায়ী" : "পরীক্ষা বাছাই করেননি, তাই সব দেখাচ্ছে"}</span>
            <strong className="text-[15px]">{trackName ?? "বাছাই করুন"}</strong>
            {trackName ? (
              <button type="button" aria-expanded={changing} onClick={() => setChanging(!changing)} className="self-start font-semibold text-navy">
                {changing ? "না, এটাই থাক" : "পরীক্ষা বদলান"}
              </button>
            ) : (
              <Link href="/#pick" onClick={onClose} className="font-semibold text-navy">
                আমার পরীক্ষা বাছাই করি
              </Link>
            )}
          </div>
        </div>

        {choosing && (
          <div className="flex min-w-0 flex-[2_1_440px] flex-col gap-2.5">
            <StepHead n="১" text="প্রথমে পরীক্ষা বাছাই করুন" />
            <div className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-1.5">
              {groups.map((g, gi) => (
                <div key={g.key} className="contents">
                  <span
                    className={`col-span-full flex items-center gap-2 border-b border-line pb-1.5 text-[15px] font-bold text-navy ${gi ? "mt-3" : ""}`}
                  >
                    <Icon name={g.key === "job" ? "job" : "grad"} size={18} />
                    {g.name}
                    <span className="text-[13px] font-medium text-muted">{bn(g.cats.length)}টি</span>
                  </span>
                  {g.cats.map((c, ci) => {
                    const mine = c.id === pickedRootId;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => choose(c.id)}
                        aria-current={mine ? "true" : undefined}
                        className={`flex min-h-[52px] w-full items-center gap-2.5 rounded-xl border px-2.5 py-1.5 text-left ${
                          mine ? "border-navy bg-navy-soft" : "border-transparent hover:bg-bg"
                        }`}
                      >
                        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${tone(ci)}`}>
                          <Icon name={iconFromRemix(c.icon)} size={16} />
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col">
                          <strong className="text-sm leading-snug">{label(c)}</strong>
                          {describe(c) && <span className="text-xs leading-snug text-muted">{describe(c)}</span>}
                        </span>
                        {mine && <span className="shrink-0 rounded-full bg-navy px-2 py-0.5 text-[11px] font-bold text-surface">আপনার</span>}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
            <Link href="/#pick" onClick={onClose} className="self-start text-sm font-semibold text-navy">
              নির্দিষ্ট পদ বা ভাগ বাছাই করুন ›
            </Link>
          </div>
        )}

        <div className="flex min-w-[220px] flex-[1_1_230px] flex-col gap-2.5">
          {choosing ? <StepHead n="২" text={`তারপর ${s.waysHead}`} /> : <strong className="text-[17px] leading-snug">{s.waysHead}</strong>}
          <div className={choosing ? "flex flex-col gap-1" : "grid grid-cols-2 gap-2"}>
            {s.ways.map(([t, sub, href]) => (
              <Link key={t} href={href} onClick={onClose} className="flex flex-col rounded-xl border border-transparent bg-bg px-3 py-2.5 hover:border-line">
                <strong className="text-sm">{t}</strong>
                <span className="text-xs text-muted">{sub}</span>
              </Link>
            ))}
          </div>
          <span className="mt-1 text-[13px] font-bold tracking-wide text-muted">ভেতরে যে ফিল্টার থাকবে</span>
          <div className="flex flex-wrap gap-1.5">
            {s.filters.map((f) => (
              <span key={f} className="rounded-full border border-line px-2.5 py-1 text-[13px]">
                {f}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="border-t border-line bg-bg">
        <div className="container-x flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
          <span className="flex min-w-0 flex-[1_1_360px] flex-wrap items-center gap-x-1.5 gap-y-1 text-sm">
            <span className="text-muted">যেমন:</span>
            {crumbs.map((t, i) => (
              <span key={i} className="flex items-center gap-1.5">
                <span className={i === crumbs.length - 1 ? "font-bold" : i === 0 ? "font-semibold text-navy" : ""}>{t}</span>
                {i < crumbs.length - 1 && (
                  <span aria-hidden="true" className="text-muted">
                    ›
                  </span>
                )}
              </span>
            ))}
          </span>
          <Link href={s.href} onClick={onClose} className="flex h-10 items-center gap-1.5 rounded-xl bg-navy px-4 text-sm font-semibold text-surface hover:text-surface">
            সব {s.name} দেখুন
            <Icon name="arrow" size={16} stroke={2.4} />
          </Link>
          <button type="button" onClick={onClose} className="flex h-10 items-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 text-sm font-semibold">
            <Icon name="close" size={16} stroke={2.4} />
            বন্ধ করুন
          </button>
        </div>
      </div>
    </div>
  );
}

/** Numbered heading of a step in the mega menu. */
function StepHead({ n, text }: { n: string; text: string }) {
  return (
    <span className="flex items-center gap-2.5 text-[17px] font-bold leading-snug text-ink">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy text-lg leading-none text-surface">{n}</span>
      {text}
    </span>
  );
}
