"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { btn, Empty, Skeleton } from "@/components/ui/kit";

/**
 * Account-only pages (like the app's _needsLogin list). Guests see a login prompt that brings them back
 * here afterwards; signed-in learners see the page.
 */
export function RequireLogin({ children, title = "এই পাতা দেখতে লগইন করুন", sub }: { children: React.ReactNode; title?: string; sub?: string }) {
  const { user, ready } = useAuth();
  const path = usePathname();
  if (!ready)
    return (
      <div className="container-x pt-8">
        <Skeleton rows={2} />
      </div>
    );
  if (!user)
    return (
      <div className="container-x max-w-[640px] py-16">
        <Empty
          title={title}
          sub={sub ?? "লগইন করলে আপনার অগ্রগতি, ফলাফল আর সেটিংস অ্যাপ আর ওয়েবে একসাথে থাকবে।"}
          action={
            <div className="flex gap-2">
              <Link href={`/login?next=${encodeURIComponent(path)}`} className={btn.navy}>
                লগইন
              </Link>
              <Link href="/register" className={btn.primary}>
                ফ্রি অ্যাকাউন্ট
              </Link>
            </div>
          }
        />
      </div>
    );
  return <>{children}</>;
}
