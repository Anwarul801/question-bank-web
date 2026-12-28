"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { useTrack } from "@/components/track/TrackProvider";
import { SITE } from "@/lib/site";

const KEY = "abc.trackbar"; // "closed" once the visitor has closed the bar

/** Bottom bar: pick an exam (optional on the web) + get the app. Once closed it stays away in this browser. */
export function StickyTrackBar() {
  const { picked } = useTrack();
  const current = picked?.path[picked.path.length - 1];
  const [show, setShow] = useState(false); // shown only after this browser's choice is read, so a closed bar never flashes

  useEffect(() => {
    let closed = false;
    try {
      closed = localStorage.getItem(KEY) === "closed";
    } catch {
      /* storage blocked: show it */
    }
    setShow(!closed);
  }, []);

  const close = () => {
    setShow(false);
    try {
      localStorage.setItem(KEY, "closed");
    } catch {
      /* ignore */
    }
  };

  if (!show) return null;

  return (
    <div data-track-bar className="sticky bottom-0 z-20 border-t border-line bg-surface shadow-[0_-10px_30px_rgba(11,27,51,.12)]">
      <div className="container-x flex items-center gap-x-3 py-2 sm:py-3">
        <span className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-navy-soft text-navy sm:flex">
          <Icon name="target" size={18} />
        </span>
        <span className="min-w-0 flex-1 text-[13px] leading-snug sm:text-[15px] sm:leading-normal">
          {current ? (
            <>
              আপনার পরীক্ষা: <strong>{current}</strong>
              <span className="hidden sm:inline">। প্রশ্ন আর মডেল টেস্ট এই অনুযায়ী সাজানো হচ্ছে।</span>
              <Link href="/#pick" className="ml-1.5 whitespace-nowrap font-semibold text-navy underline sm:hidden">
                বদলান
              </Link>
            </>
          ) : (
            <>
              <Link href="/#pick" className="font-semibold text-navy underline sm:hidden">
                আপনার পরীক্ষা বাছাই করুন
              </Link>
              <span className="hidden sm:inline">আপনার পরীক্ষা বাছাই করুন, প্রশ্ন আর মডেল টেস্ট সেই অনুযায়ী সাজানো হবে।</span>
            </>
          )}
        </span>
        <Link href="/#pick" className="hidden h-11 items-center rounded-xl border border-navy px-4 font-semibold text-navy sm:flex">
          {current ? "বদলান" : "পরীক্ষা বাছাই করুন"}
        </Link>
        <a href={SITE.playStore} className="flex h-10 shrink-0 items-center gap-2 rounded-xl bg-red text-sm sm:h-11 sm:text-base px-4 font-semibold text-white hover:text-white">
          <Icon name="download" size={18} />
          অ্যাপ ডাউনলোড
        </a>
        <button
          type="button"
          onClick={close}
          aria-label="এই বার বন্ধ করুন"
          title="বন্ধ করুন"
          className="-mr-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-muted hover:bg-bg hover:text-ink sm:h-11 sm:w-11"
        >
          <Icon name="close" size={18} stroke={2.4} />
        </button>
      </div>
    </div>
  );
}
