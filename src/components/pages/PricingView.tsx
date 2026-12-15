"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { errorText, Msg } from "@/components/auth/AuthUi";
import { Icon } from "@/components/ui/Icon";
import { btn, Empty, PageHead, Skeleton } from "@/components/ui/kit";
import { bn } from "@/lib/bn";
import { api } from "@/lib/client";
import type { Package } from "@/lib/types";

type Method = { key: string; label: string };

const COMPARE: [string, string, string][] = [
  ["প্রশ্ন ব্যাংকের সব MCQ", "আছে", "আছে"],
  ["প্রতিটি প্রশ্নের ব্যাখ্যা", "আছে", "আছে"],
  ["বিগত প্রশ্নপত্র", "আছে", "আছে"],
  ["মডেল টেস্ট", "আছে", "সব, বিজ্ঞাপন ছাড়া"],
  ["লাইভ পরীক্ষা ও মেধাতালিকা", "আছে", "আছে"],
  ["লিখিত ও ভাইভা প্রস্তুতি", "আছে", "আছে"],
  ["অফলাইনে পড়ার ডাউনলোড", "—", "আছে"],
  ["ভুলের তালিকা আর বিষয়ভিত্তিক রিপোর্ট", "সাধারণ", "বিস্তারিত"],
  ["ওয়েব আর অ্যাপে একই অ্যাকাউন্ট", "আছে", "আছে"],
];

const per = (days: number) => (days <= 31 ? "মাস" : days <= 95 ? "৩ মাস" : days <= 190 ? "৬ মাস" : "বছর");

export function PricingView() {
  const { user } = useAuth();
  const [plans, setPlans] = useState<Package[] | null>(null);
  const [methods, setMethods] = useState<Method[]>([]);
  const [yearly, setYearly] = useState(false);
  const [chosen, setChosen] = useState<Package | null>(null);
  const [method, setMethod] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    api<Package[]>("packages").then(setPlans).catch(() => setPlans([]));
    api<{ payments: { methods: Method[] } }>("config")
      .then((c) => {
        const m = c.payments.methods.filter((x) => x.key !== "manual");
        setMethods(m);
        setMethod(m[0]?.key ?? "");
      })
      .catch(() => setMethods([]));
  }, []);

  const hasYearly = !!plans?.some((p) => p.duration_days > 300);
  const shown = (plans ?? []).filter((p) => !hasYearly || (yearly ? p.duration_days > 300 : p.duration_days <= 300));

  const pay = async () => {
    if (!chosen) return;
    setBusy(true);
    setMsg(null);
    try {
      const r = await api<{ payment: { status: string }; redirect_url: string | null }>("checkout", { method: "POST", body: { package_id: chosen.id, method } });
      if (r.redirect_url) location.href = r.redirect_url;
      else if (r.payment.status === "paid") setMsg("পেমেন্ট হয়ে গেছে, প্রিমিয়াম চালু হয়েছে।");
    } catch (e) {
      setMsg(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHead icon="grid" title="প্রিমিয়াম প্ল্যান" sub="এখন সব ফিচার ফ্রি। প্রিমিয়াম নিলে বিজ্ঞাপন ছাড়া পড়া, অফলাইন ডাউনলোড আর বিস্তারিত রিপোর্ট।" />
      <div className="container-x flex flex-col gap-8 pb-18 pt-8">
        {hasYearly && (
          <div role="group" aria-label="মেয়াদ" className="flex gap-1 self-center rounded-2xl border border-line bg-surface p-1.5">
            {["মাসিক", "বার্ষিক"].map((t, i) => (
              <button key={t} type="button" aria-pressed={yearly === !!i} onClick={() => setYearly(!!i)} className={`h-11 rounded-xl px-5 font-semibold ${yearly === !!i ? "bg-navy text-surface" : "text-muted"}`}>
                {t}
              </button>
            ))}
          </div>
        )}

        {plans === null && <Skeleton rows={1} />}
        {plans?.length === 0 && <Empty title="এখন সব ফিচার সম্পূর্ণ ফ্রি" sub="প্রিমিয়াম প্ল্যান শীঘ্রই আসছে। ততক্ষণ সব কিছু বিনামূল্যে ব্যবহার করুন।" action={<Link href="/questions" className={btn.navy}>প্রস্তুতি শুরু করুন</Link>} />}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {shown.map((p) => (
            <div key={p.id} className={`relative flex flex-col gap-4 rounded-[24px] border-2 bg-surface p-6 ${p.is_featured ? "border-red shadow-card" : "border-line"}`}>
              {p.is_featured && <span className="absolute -top-3 left-6 rounded-full bg-red px-3 py-1 text-xs font-bold text-white">সবচেয়ে জনপ্রিয়</span>}
              <h2 className="text-2xl font-bold">{p.name}</h2>
              <div className="flex items-baseline gap-2">
                <strong className="font-display text-4xl">৳{bn(p.payable)}</strong>
                <span className="text-muted">/ {per(p.duration_days)}</span>
                {p.sale_price !== null && p.sale_price < p.price && <s className="text-muted">৳{bn(p.price)}</s>}
              </div>
              {p.short_description && <p className="text-[15px] text-muted">{p.short_description}</p>}
              <ul className="flex flex-col gap-2">
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-[15px]">
                    <Icon name="check" size={18} stroke={3} className="mt-0.5 shrink-0 text-ok" />
                    {f}
                  </li>
                ))}
              </ul>
              {user ? (
                <button type="button" onClick={() => setChosen(p)} className={`${p.is_featured ? btn.primary : btn.navy} mt-auto`}>
                  এই প্ল্যান নিন
                </button>
              ) : (
                <Link href="/login" className={`${btn.navy} mt-auto`}>
                  লগইন করে নিন
                </Link>
              )}
            </div>
          ))}
        </div>

        {chosen && (
          <section id="checkout" aria-label="পেমেন্ট" className="flex max-w-[640px] flex-col gap-4 self-center rounded-[24px] border border-line bg-surface p-6">
            <h2 className="text-2xl font-bold">পেমেন্ট</h2>
            <p className="text-muted">
              {chosen.name} · ৳{bn(chosen.payable)} · {bn(chosen.duration_days)} দিন
            </p>
            <div className="flex flex-col gap-2">
              {methods.map((m) => (
                <label key={m.key} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3.5 ${method === m.key ? "border-navy bg-navy-soft" : "border-line"}`}>
                  <input type="radio" name="method" value={m.key} checked={method === m.key} onChange={() => setMethod(m.key)} className="h-5 w-5 accent-[#124E84]" />
                  <strong>{m.label}</strong>
                </label>
              ))}
              {!methods.length && <span className="text-sm text-muted">পেমেন্ট মাধ্যম লোড হচ্ছে…</span>}
            </div>
            <Msg text={msg} />
            <button type="button" onClick={pay} disabled={busy || !method} className={`${btn.primary} h-12`}>
              {busy ? "অপেক্ষা করুন…" : `৳${bn(chosen.payable)} পেমেন্ট করুন`}
            </button>
            <span className="text-[13px] text-muted">চাপ দিলে পেমেন্ট মাধ্যমের নিজের পেজ খুলবে। আমরা কার্ড বা বিকাশ পিন রাখি না।</span>
          </section>
        )}

        <section aria-label="তুলনা" className="flex flex-col gap-4">
          <h2 className="text-center text-3xl font-bold">ফ্রি আর প্রিমিয়ামে কী কী পাবেন</h2>
          <div className="overflow-x-auto rounded-[20px] border border-line bg-surface">
            <table className="w-full min-w-[520px] border-collapse text-left text-[15px]">
              <thead>
                <tr className="border-b border-line">
                  <th className="px-4 py-3">ফিচার</th>
                  <th className="px-4 py-3">ফ্রি</th>
                  <th className="px-4 py-3 text-navy">প্রিমিয়াম</th>
                </tr>
              </thead>
              <tbody>
                {COMPARE.map(([f, a, b]) => (
                  <tr key={f} className="border-b border-line last:border-0">
                    <td className="px-4 py-3">{f}</td>
                    <td className="px-4 py-3 text-muted">{a}</td>
                    <td className="px-4 py-3 font-semibold">{b}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  );
}
