"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { webLink } from "@/components/account/shared";
import { Icon } from "@/components/ui/Icon";
import type { HomeSettings } from "@/lib/types";

const KEY = "abc.notice"; // the text that was closed; a new notice shows again

/** Admin › Website Home › Notice bar. Goes away at its end time even on a page that is still cached. */
export function NoticeBar({ notice }: { notice: HomeSettings["notice"] | undefined }) {
  const [show, setShow] = useState(true);
  useEffect(() => {
    if (!notice) return;
    let closed: string | null = null;
    try {
      closed = localStorage.getItem(KEY);
    } catch {
      /* ignore */
    }
    const left = notice.ends_at ? new Date(notice.ends_at).getTime() - Date.now() : null;
    const hide = closed === notice.text || (left !== null && left <= 0);
    const t = hide || left !== null ? setTimeout(() => setShow(false), hide ? 0 : Math.min(left!, 2 ** 31 - 1)) : undefined;
    return () => clearTimeout(t);
  }, [notice]);
  if (!notice || !show) return null;

  const close = () => {
    setShow(false);
    try {
      localStorage.setItem(KEY, notice.text);
    } catch {
      /* ignore */
    }
  };
  const link = "font-bold text-white underline underline-offset-4 hover:text-white";
  // Admin link: a site path opens here, a full address in a new tab, an empty / broken one shows no link.
  const to = webLink(notice.link);
  return (
    <div className="bg-red text-white">
      <div className="container-x flex items-center gap-4 py-2">
        <p className="flex min-w-0 flex-1 flex-wrap items-center justify-center gap-x-4 text-center text-[15px]">
          <span>{notice.text}</span>
          {to &&
            (!to.external ? (
              <Link href={to.href} className={link}>
                {notice.link_text || "বিস্তারিত"}
              </Link>
            ) : (
              <a href={to.href} target="_blank" rel="noopener" className={link}>
                {notice.link_text || "বিস্তারিত"}
              </a>
            ))}
        </p>
        <button type="button" onClick={close} aria-label="নোটিশ বন্ধ করুন" className="flex h-10 w-10 shrink-0 items-center justify-center rounded">
          <Icon name="close" size={18} />
        </button>
      </div>
    </div>
  );
}
