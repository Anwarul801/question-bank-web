"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { card, Column, copyText, money, Pill } from "@/components/account/shared";
import type { CouponPrice, Payment, PayConfig } from "@/components/account/types";
import { errorText, Msg } from "@/components/auth/AuthUi";
import { RequireLogin } from "@/components/auth/RequireLogin";
import { Icon, type IconName } from "@/components/ui/Icon";
import { btn, ErrorBox, PageHead, Skeleton } from "@/components/ui/kit";
import { bn } from "@/lib/bn";
import { api } from "@/lib/client";
import type { Package } from "@/lib/types";

const METHOD_INFO: Record<string, [IconName, string]> = {
  bkash: ["money", "বিকাশ অ্যাপের মতো পিন দিয়ে পেমেন্ট"],
  sslcommerz: ["card", "কার্ড, নগদ, রকেট, ইন্টারনেট ব্যাংকিং"],
  manual: ["send", "Send Money করে TrxID দিন, যাচাইয়ের পর চালু"],
};
const WALLETS: [keyof NonNullable<PayConfig["manual"]>, string][] = [
  ["bkash", "বিকাশ"],
  ["nagad", "নগদ"],
  ["rocket", "রকেট"],
];

export function CheckoutView({ id }: { id: string }) {
  return (
    <RequireLogin title="প্যাকেজ কিনতে লগইন করুন">
      <Inner id={Number(id)} />
    </RequireLogin>
  );
}

function Inner({ id }: { id: number }) {
  const router = useRouter();
  const [pkg, setPkg] = useState<Package | null>(null);
  const [cfg, setCfg] = useState<PayConfig | null>(null);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const [method, setMethod] = useState("");
  const [code, setCode] = useState("");
  const [price, setPrice] = useState<(CouponPrice & { code: string }) | null>(null);
  const [couponMsg, setCouponMsg] = useState<string | null>(null);
  const [wallet, setWallet] = useState<string>("bkash");
  const [sender, setSender] = useState("");
  const [trx, setTrx] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoadErr(null);
    Promise.all([api<Package[]>("packages"), api<{ payments: PayConfig }>("config")])
      .then(([list, c]) => {
        const p = list.find((x) => x.id === id);
        if (!p) throw new Error("এই প্যাকেজটি এখন আর পাওয়া যাচ্ছে না।");
        setPkg(p);
        setCfg(c.payments);
        const first = c.payments.methods[0]?.key ?? "";
        setMethod((m) => m || first);
        const w = WALLETS.find(([k]) => c.payments.manual?.[k]);
        if (w) setWallet(w[0]);
      })
      .catch((e) => setLoadErr((e as Error).message));
  }, [id]);

  useEffect(load, [load]);

  const checkCoupon = async () => {
    const c = code.trim();
    if (!c) return;
    setCouponMsg(null);
    try {
      const r = await api<CouponPrice>("coupons/check", { method: "POST", body: { package_id: id, code: c } });
      setPrice({ ...r, code: c });
    } catch (e) {
      setPrice(null);
      setCouponMsg(errorText(e));
    }
  };

  const pay = async () => {
    if (!method) return setMsg("পেমেন্টের মাধ্যম বেছে নিন।");
    if (code.trim() && !price) return setMsg("কুপন কোডটি আগে “প্রয়োগ” চেপে যাচাই করুন, অথবা মুছে দিন।");
    if (method === "manual" && (!sender.trim() || !trx.trim())) return setMsg("যে নম্বর থেকে পাঠিয়েছেন আর TrxID দুটোই লিখুন।");
    setBusy(true);
    setMsg(null);
    try {
      const r = await api<{ payment: Payment; redirect_url: string | null }>("checkout", {
        method: "POST",
        body: {
          package_id: id,
          method,
          coupon: price?.code || null,
          ...(method === "manual" ? { sender: sender.trim(), trx_id: trx.trim(), wallet } : {}),
        },
      });
      try {
        sessionStorage.setItem("abc.last_invoice", r.payment.invoice);
      } catch {
        /* ignore */
      }
      if (r.redirect_url) location.href = r.redirect_url;
      else router.push(`/payment/${encodeURIComponent(r.payment.invoice)}`);
    } catch (e) {
      setMsg(errorText(e));
      setBusy(false);
    }
  };

  const payable = price?.payable ?? pkg?.payable ?? 0;
  const saved = pkg ? pkg.price - payable : 0;
  const manual = cfg?.manual;
  const wallets = WALLETS.filter(([k]) => manual?.[k]);

  return (
    <>
      <PageHead icon="card" title="পেমেন্ট" sub="প্যাকেজ, কুপন আর পেমেন্টের মাধ্যম বেছে নিন।" action={<Link href="/pricing" className={btn.ghost}>সব প্ল্যান</Link>} />
      <Column>
        {loadErr && <ErrorBox text={loadErr} onRetry={load} />}
        {!pkg && !loadErr && <Skeleton rows={3} />}
        {pkg && cfg && (
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
            <div className="flex min-w-0 flex-1 flex-col gap-4">
              <div className="relative flex items-center gap-4 overflow-hidden rounded-[24px] bg-deep p-6 text-white">
                <div aria-hidden="true" className="absolute -right-24 -top-28 h-[260px] w-[260px] rounded-full bg-[radial-gradient(circle,rgba(242,165,22,.35),transparent_65%)]" />
                <span className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-[#FFC56B]">
                  <Icon name="star" size={30} />
                </span>
                <div className="relative flex min-w-0 flex-1 flex-col">
                  <strong className="text-xl">{pkg.name}</strong>
                  <span className="text-sm text-[#C9D8EA]">{bn(pkg.duration_days)} দিনের প্রিমিয়াম</span>
                </div>
                <div className="relative flex flex-col items-end">
                  {saved > 0 && <s className="text-sm text-[#C9D8EA]">{money(pkg.price)}</s>}
                  <strong className="font-display text-3xl">{money(payable)}</strong>
                </div>
              </div>

              <section className={`${card} flex flex-col gap-3`} aria-label="কুপন">
                <h2 className="flex items-center gap-2 text-lg font-bold">
                  <Icon name="ticket" size={20} className="text-navy" /> কুপন কোড
                </h2>
                <form
                  className="flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    checkCoupon();
                  }}
                >
                  <label htmlFor="coupon" className="sr-only">কুপন কোড</label>
                  <input
                    id="coupon"
                    value={code}
                    onChange={(e) => {
                      setCode(e.target.value.toUpperCase());
                      if (price && e.target.value.trim().toUpperCase() !== price.code) setPrice(null);
                      setCouponMsg(null);
                    }}
                    placeholder="কোড থাকলে লিখুন"
                    autoComplete="off"
                    className="h-12 min-w-0 flex-1 rounded-xl border border-line bg-surface px-3.5 text-[16px] uppercase tracking-wider text-ink"
                  />
                  <button type="submit" disabled={!code.trim()} className={`${btn.navy} h-12`}>
                    প্রয়োগ
                  </button>
                </form>
                {price && (
                  <div className="flex items-center justify-between rounded-xl bg-ok-soft px-3.5 py-2.5 text-ok">
                    <span className="flex items-center gap-1.5 font-semibold">
                      <Icon name="check" size={16} stroke={3} /> কুপন প্রয়োগ হয়েছে
                    </span>
                    <strong>ছাড় {money(price.discount)}</strong>
                  </div>
                )}
                <Msg text={couponMsg} />
              </section>

              <section className={`${card} flex flex-col gap-3`} aria-label="পেমেন্টের মাধ্যম">
                <h2 className="text-lg font-bold">পেমেন্টের মাধ্যম</h2>
                {cfg.methods.length === 0 && <p className="text-muted">এখন অনলাইন পেমেন্ট বন্ধ আছে।</p>}
                <div role="radiogroup" className="flex flex-col gap-2">
                  {cfg.methods.map((m) => {
                    const [icon, sub] = METHOD_INFO[m.key] ?? ["money", ""];
                    const on = method === m.key;
                    return (
                      <label key={m.key} className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-3.5 transition ${on ? "border-navy bg-navy-soft" : "border-line hover:border-navy"}`}>
                        <input type="radio" name="method" value={m.key} checked={on} onChange={() => setMethod(m.key)} className="sr-only" />
                        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${on ? "bg-navy text-surface" : "bg-bg text-navy"}`}>
                          <Icon name={icon} size={22} />
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col">
                          <strong>{m.label}</strong>
                          {sub && <span className="text-[13px] text-muted">{sub}</span>}
                        </span>
                        <span className={`flex h-6 w-6 items-center justify-center rounded-full border-2 ${on ? "border-navy bg-navy text-surface" : "border-line"}`}>{on && <Icon name="check" size={14} stroke={3} />}</span>
                      </label>
                    );
                  })}
                </div>
              </section>

              {method === "manual" && manual && (
                <section className={`${card} flex flex-col gap-4`} aria-label="যেভাবে পাঠাবেন">
                  <h2 className="text-lg font-bold">যেভাবে পাঠাবেন</h2>
                  <Step n={1} text={`নিচের যেকোনো নম্বরে ${money(payable)} Send Money করুন`} />
                  <div className="flex flex-col gap-2">
                    {wallets.map(([k, label]) => (
                      <div key={k} className="flex items-center gap-3 rounded-xl bg-bg py-1.5 pl-3.5 pr-1.5">
                        <span className="w-14 font-bold text-muted">{label}</span>
                        <strong className="flex-1 font-display text-lg tracking-wide">{manual[k]}</strong>
                        <button
                          type="button"
                          onClick={async () => {
                            if (await copyText(String(manual[k]))) setCopied(k);
                          }}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-navy"
                        >
                          <Icon name={copied === k ? "check" : "copy"} size={16} /> {copied === k ? "কপি হয়েছে" : "কপি"}
                        </button>
                      </div>
                    ))}
                  </div>
                  {manual.note && <p className="text-sm leading-relaxed text-muted">{manual.note}</p>}
                  <Step n={2} text="কোন মাধ্যমে পাঠিয়েছেন?" />
                  <div className="flex gap-2">
                    {wallets.map(([k, label]) => (
                      <button key={k} type="button" aria-pressed={wallet === k} onClick={() => setWallet(k)} className={`h-11 flex-1 rounded-xl border font-semibold ${wallet === k ? "border-navy bg-navy text-surface" : "border-line"}`}>
                        {label}
                      </button>
                    ))}
                  </div>
                  <Step n={3} text="নম্বর ও TrxID লিখুন" />
                  <label htmlFor="sender" className="sr-only">যে নম্বর থেকে পাঠিয়েছেন</label>
                  <input id="sender" value={sender} onChange={(e) => setSender(e.target.value)} inputMode="tel" placeholder="যে নম্বর থেকে পাঠিয়েছেন" className="h-12 rounded-xl border border-line bg-surface px-3.5 text-[16px] text-ink" />
                  <label htmlFor="trx" className="sr-only">Transaction ID</label>
                  <input id="trx" value={trx} onChange={(e) => setTrx(e.target.value.toUpperCase())} placeholder="Transaction ID (TrxID)" className="h-12 rounded-xl border border-line bg-surface px-3.5 text-[16px] uppercase text-ink" />
                </section>
              )}
            </div>

            <aside aria-label="মোট" className="flex flex-col gap-4 rounded-[24px] border border-line bg-surface p-6 shadow-card lg:sticky lg:top-24 lg:w-[340px] lg:shrink-0">
              <h2 className="text-lg font-bold">সারসংক্ষেপ</h2>
              <dl className="flex flex-col gap-2 text-[15px]">
                <div className="flex justify-between">
                  <dt className="text-muted">প্যাকেজ</dt>
                  <dd className="font-semibold">{pkg.name}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted">মূল্য</dt>
                  <dd className="font-semibold">{money(pkg.price)}</dd>
                </div>
                {pkg.payable < pkg.price && (
                  <div className="flex justify-between text-ok">
                    <dt>অফার ছাড়</dt>
                    <dd className="font-semibold">−{money(pkg.price - pkg.payable)}</dd>
                  </div>
                )}
                {price && price.discount > 0 && (
                  <div className="flex justify-between text-ok">
                    <dt>কুপন ({price.code})</dt>
                    <dd className="font-semibold">−{money(price.discount)}</dd>
                  </div>
                )}
                <div className="mt-1 flex items-baseline justify-between border-t border-line pt-3">
                  <dt className="font-bold">মোট</dt>
                  <dd className="font-display text-3xl font-bold">{money(payable)}</dd>
                </div>
              </dl>
              {saved > 0 && <Pill tone="ok" className="self-start">{money(saved)} সাশ্রয়</Pill>}
              <Msg text={msg} />
              <button type="button" onClick={pay} disabled={busy || cfg.methods.length === 0} className={`${btn.primary} h-12`}>
                {busy ? "অপেক্ষা করুন…" : method === "manual" ? "TrxID জমা দিন" : `${money(payable)} পেমেন্ট করুন`}
              </button>
              <span className="flex items-center gap-1.5 text-[13px] text-muted">
                <Icon name="lock" size={14} /> নিরাপদ পেমেন্ট · কার্ড বা পিনের তথ্য আমরা রাখি না
              </span>
            </aside>
          </div>
        )}
      </Column>
    </>
  );
}

function Step({ n, text }: { n: number; text: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-navy text-xs font-bold text-surface">{bn(n)}</span>
      <strong>{text}</strong>
    </div>
  );
}
