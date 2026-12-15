"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Column, money } from "@/components/account/shared";
import type { Payment } from "@/components/account/types";
import { useAuth } from "@/components/auth/AuthProvider";
import { RequireLogin } from "@/components/auth/RequireLogin";
import { fmtDate } from "@/components/exam/ExamCardView";
import { Icon, type IconName } from "@/components/ui/Icon";
import { btn, Empty, ErrorBox, PageHead } from "@/components/ui/kit";
import { api } from "@/lib/client";

const MAX_CHECKS = 6;
const METHOD: Record<string, string> = { bkash: "বিকাশ", sslcommerz: "SSLCommerz", manual: "ম্যানুয়াল (Send Money)" };

/**
 * The gateway comes back to {payments.return_url}?invoice=…&status=… — set that to this site's /payment
 * (or /payment/result). /payment/{invoice} is also linked from the payment history.
 */
export function PaymentFromQuery() {
  const sp = useSearchParams();
  const fromQuery = sp.get("invoice");
  // no ?invoice: the one this browser started last (read after mount, sessionStorage is browser-only)
  const [saved, setSaved] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    if (fromQuery) return;
    let v: string | null = null;
    try {
      v = sessionStorage.getItem("abc.last_invoice");
    } catch {
      /* ignore */
    }
    setSaved(v);
  }, [fromQuery]);
  if (!fromQuery && saved === undefined) return null;
  return <PaymentView invoice={fromQuery ?? saved ?? ""} />;
}

export function PaymentView({ invoice }: { invoice: string }) {
  return (
    <RequireLogin title="পেমেন্টের অবস্থা দেখতে লগইন করুন">
      <PageHead icon="receipt" title="পেমেন্টের অবস্থা" sub={invoice ? `ইনভয়েস ${invoice}` : undefined} />
      <Column>{invoice ? <Status invoice={invoice} /> : <Empty title="কোনো পেমেন্ট পাওয়া যায়নি" sub="পেমেন্টের ইতিহাস থেকে ইনভয়েস খুলুন।" action={<Link href="/account/subscriptions" className={btn.navy}>প্যাকেজ ও পেমেন্ট</Link>} />}</Column>
    </RequireLogin>
  );
}

function Status({ invoice }: { invoice: string }) {
  const { refresh } = useAuth();
  const [p, setP] = useState<Payment | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checks, setChecks] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [round, setRound] = useState(0); // bump to start checking again from the first try

  useEffect(() => {
    let alive = true;
    const check = async (n: number) => {
      try {
        const r = await api<Payment>(`payments/${encodeURIComponent(invoice)}`);
        if (!alive) return;
        setP(r);
        setChecks(n);
        setError(null);
        if (r.status === "paid") {
          refresh().catch(() => {});
          try {
            sessionStorage.removeItem("abc.last_invoice");
          } catch {
            /* ignore */
          }
        } else if (r.status === "pending" && r.method !== "manual" && n < MAX_CHECKS) {
          // a gateway's confirmation can land a few seconds after it sends the learner back
          timer.current = setTimeout(() => check(n + 1), 4000);
        }
      } catch (e) {
        if (alive) setError((e as Error).message);
      }
    };
    check(0);
    return () => {
      alive = false;
      if (timer.current) clearTimeout(timer.current);
    };
  }, [invoice, refresh, round]);

  const again = () => {
    setP(null);
    setError(null);
    setRound((x) => x + 1);
  };

  if (error) return <ErrorBox text={error} onRetry={again} />;

  const waiting = !p || (p.status === "pending" && p.method !== "manual" && checks < MAX_CHECKS);
  if (waiting)
    return (
      <div className="flex flex-col items-center gap-4 rounded-[24px] border border-line bg-surface px-6 py-16 text-center" role="status">
        <span className="h-14 w-14 animate-spin rounded-full border-4 border-navy-soft border-t-navy" />
        <strong className="text-xl">পেমেন্ট যাচাই হচ্ছে…</strong>
        <span className="text-muted">কয়েক সেকেন্ড লাগতে পারে, পেজটি বন্ধ করবেন না।</span>
      </div>
    );

  const unfinished = p.status === "pending" && p.method !== "manual";
  const view: [IconName, string, string, string, string] =
    p.status === "paid"
      ? ["check", "bg-ok-soft", "bg-ok", "পেমেন্ট সফল!", "আপনার প্রিমিয়াম চালু হয়েছে। এখন সব লাইভ পরীক্ষা ও সুবিধা পাবেন।"]
      : unfinished
        ? ["alert", "bg-amber-soft", "bg-amber", "পেমেন্ট সম্পন্ন হয়নি", "টাকা কেটে থাকলে একটু পরে “আবার দেখুন” চাপুন, নইলে আবার চেষ্টা করুন।"]
        : p.status === "pending"
          ? ["clock", "bg-amber-soft", "bg-amber", "যাচাই হচ্ছে", "TrxID মিলিয়ে দেখা হচ্ছে। প্যাকেজ চালু হলে নোটিফিকেশন পাবেন।"]
          : p.status === "cancelled"
            ? ["close", "bg-bg", "bg-muted", "পেমেন্ট বাতিল", "এই পেমেন্টটি বাতিল করা হয়েছে।"]
            : p.status === "refunded"
              ? ["redo", "bg-navy-soft", "bg-navy", "টাকা ফেরত দেওয়া হয়েছে", "এই পেমেন্টের টাকা ফেরত দেওয়া হয়েছে।"]
              : ["close", "bg-brand-soft", "bg-brand", "পেমেন্ট হয়নি", "টাকা কাটা হলে নিচের ইনভয়েস নম্বরসহ আমাদের জানান।"];
  const [icon, soft, strong, title, text] = view;

  const rows: [string, string | null][] = [
    ["প্যাকেজ", p.package],
    ["ইনভয়েস", p.invoice],
    ["মাধ্যম", p.method ? (METHOD[p.method] ?? p.method) : null],
    ["ট্রানজেকশন", p.transaction_id],
    ["তারিখ", fmtDate(p.paid_at ?? p.created_at) || null],
    ["মূল্য", p.discount ? money(p.amount) : null],
    ["ছাড়", p.discount ? `−${money(p.discount)}` : null],
    ["মেয়াদ", p.subscription_ends_at ? `${fmtDate(p.subscription_ends_at, false)} পর্যন্ত` : null],
  ];

  return (
    <div className="mx-auto flex w-full max-w-[560px] flex-col items-center gap-5 text-center">
      <span className={`flex h-28 w-28 items-center justify-center rounded-full ${soft}`}>
        <span className={`flex h-[76px] w-[76px] items-center justify-center rounded-full text-white shadow-card ${strong}`}>
          <Icon name={icon} size={40} stroke={3} />
        </span>
      </span>
      <div className="flex flex-col gap-1.5">
        <h2 className="text-[28px] font-bold">{title}</h2>
        <p className="leading-relaxed text-muted">{text}</p>
      </div>
      <dl className="flex w-full flex-col rounded-[20px] border border-line bg-surface px-5 py-2 text-left">
        {rows
          .filter(([, v]) => v)
          .map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 border-b border-line py-2.5 text-[15px] last:border-0">
              <dt className="text-muted">{k}</dt>
              <dd className="break-all text-right font-semibold">{v}</dd>
            </div>
          ))}
        <div className="flex items-baseline justify-between gap-4 border-t-2 border-line py-3">
          <dt className="font-bold">মোট</dt>
          <dd className="font-display text-2xl font-bold">{money(p.payable)}</dd>
        </div>
      </dl>
      <div className="flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
        {p.status === "paid" && (
          <Link href="/questions" className={`${btn.primary} h-12`}>
            <Icon name="bolt" size={18} /> প্রস্তুতি শুরু করুন
          </Link>
        )}
        {p.status === "pending" && (
          <button type="button" onClick={again} className={`${btn.outline} h-12`}>
            <Icon name="refresh" size={18} /> আবার দেখুন
          </button>
        )}
        {(unfinished || p.status === "failed" || p.status === "cancelled") && (
          <Link href="/pricing" className={`${btn.navy} h-12`}>
            আবার চেষ্টা করুন
          </Link>
        )}
        <Link href="/account/subscriptions" className={`${btn.ghost} h-12`}>
          প্যাকেজ ও পেমেন্ট
        </Link>
      </div>
    </div>
  );
}
