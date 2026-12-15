"use client";

import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { useTrack } from "@/components/track/TrackProvider";
import { SITE } from "@/lib/site";

/** Always-visible bar: pick an exam (optional on the web) + get the app. */
export function StickyTrackBar() {
  const { picked } = useTrack();
  const current = picked?.path[picked.path.length - 1];

  return (
    <div className="sticky bottom-0 z-20 border-t border-line bg-surface shadow-[0_-10px_30px_rgba(11,27,51,.12)]">
      <div className="container-x flex flex-wrap items-center gap-x-3.5 gap-y-2.5 py-3">
        <span className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-navy-soft text-navy sm:flex">
          <Icon name="target" size={18} />
        </span>
        <span className="min-w-0 flex-[1_1_100%] text-[13px] leading-normal sm:flex-[1_1_260px] sm:text-[15px]">
          {current ? (
            <>
              আপনার পরীক্ষা: <strong>{current}</strong>। প্রশ্ন আর মডেল টেস্ট এই অনুযায়ী সাজানো হচ্ছে।
            </>
          ) : (
            "আপনার পরীক্ষা বাছাই করুন, প্রশ্ন আর মডেল টেস্ট সেই অনুযায়ী সাজানো হবে।"
          )}
        </span>
        <Link href="/#pick" className="hidden h-11 items-center rounded-xl border border-navy px-4 font-semibold text-navy sm:flex">
          {current ? "বদলান" : "পরীক্ষা বাছাই করুন"}
        </Link>
        <a href={SITE.playStore} className="flex h-11 items-center gap-2 rounded-xl bg-red px-4 font-semibold text-white hover:text-white">
          <Icon name="download" size={18} />
          অ্যাপ ডাউনলোড
        </a>
      </div>
    </div>
  );
}
