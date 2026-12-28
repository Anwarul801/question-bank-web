"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon } from "@/components/ui/Icon";
import { bn } from "@/lib/bn";
import { api } from "@/lib/client";
import { useMounted } from "@/lib/use-now";

const EVENT = "abc:notifications";
const EVERY_MS = 90_000;

/** Tell every bell on the page to count again (after mark-read / read-all). */
export function notifyBell() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(EVENT));
}

/**
 * Header bell: polls GET notifications/unread-count while signed in, shows the count, links to /notifications.
 * Renders nothing for guests.
 */
export function NotificationBell({ className = "" }: { className?: string }) {
  const auth = useAuth();
  const mounted = useMounted();
  const user = mounted ? auth.user : null; // the header hydrates late: match the server HTML first
  const path = usePathname();
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!user) return;
    let alive = true;
    const load = () => {
      if (document.visibilityState === "hidden") return;
      api<{ unread: number }>("notifications/unread-count")
        .then((r) => alive && setCount(Number(r?.unread) || 0))
        .catch(() => {});
    };
    load();
    const t = setInterval(load, EVERY_MS);
    window.addEventListener(EVENT, load);
    document.addEventListener("visibilitychange", load);
    return () => {
      alive = false;
      clearInterval(t);
      window.removeEventListener(EVENT, load);
      document.removeEventListener("visibilitychange", load);
    };
  }, [user, path]);

  if (!user) return null;
  const shown = count > 99 ? "৯৯+" : bn(count);
  return (
    <Link
      href="/notifications"
      aria-label={count ? `নোটিফিকেশন, ${shown}টি নতুন` : "নোটিফিকেশন"}
      className={`relative flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface text-ink hover:text-navy ${className}`}
    >
      <Icon name="bell" size={20} />
      {count > 0 && (
        <span aria-hidden="true" className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-surface bg-red px-1 text-[11px] font-bold leading-none text-white">
          {shown}
        </span>
      )}
    </Link>
  );
}
