"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { AuthShell, errorText, Field, GoogleButton, Msg, OrLine } from "@/components/auth/AuthUi";
import { useTrack } from "@/components/track/TrackProvider";
import { btn, ExamSelect } from "@/components/ui/kit";
import { api } from "@/lib/client";
import type { User } from "@/lib/types";

const POINTS = ["সব প্রশ্ন, ব্যাখ্যা আর বিগত প্রশ্নপত্র", "মডেল টেস্ট আর লাইভ পরীক্ষায় র‍্যাঙ্ক", "ভুলের তালিকা আর বিষয়ভিত্তিক দক্ষতা", "সার্কুলার ফলো আর রিমাইন্ডার"];

export function RegisterView() {
  const { signIn } = useAuth();
  const { picked } = useTrack();
  const [step, setStep] = useState(0); // 0 form, 1 verify e-mail, 2 done
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [agree, setAgree] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok?: boolean } | null>(null);
  const [referral, setReferral] = useState("");
  useEffect(() => setReferral(new URLSearchParams(location.search).get("ref") ?? ""), []);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setMsg(null);
    try {
      await fn();
    } catch (e) {
      setMsg({ text: errorText(e) });
    } finally {
      setBusy(false);
    }
  };

  const create = () =>
    run(async () => {
      const r = await api<{ token: string; user: User }>("auth/register", {
        method: "POST",
        body: { name, email, password: pw, referral_code: referral || undefined, device_name: "Web" },
      });
      signIn(r.token, r.user);
      setStep(1);
    });

  const verify = () =>
    run(async () => {
      await api("auth/verify-email", { method: "POST", body: { code } });
      setStep(2);
    });

  const resend = () =>
    run(async () => {
      await api("auth/verify-email/send", { method: "POST" });
      setMsg({ text: "নতুন কোড পাঠানো হয়েছে।", ok: true });
    });

  const steps = ["তথ্য দিন", "ইমেইল যাচাই", "শুরু করুন"];

  return (
    <AuthShell
      title="প্রস্তুতি শুরু হোক আজ থেকেই"
      sub="আপনার পরীক্ষা বেছে নিন, বাকিটা আমরা সাজিয়ে দেব।"
      points={POINTS}
      extra={
        <ol className="relative flex gap-2">
          {steps.map((s, i) => (
            <li key={s} className={`flex-1 rounded-xl px-3 py-2 text-center text-sm ${i <= step ? "bg-white text-deep font-semibold" : "bg-white/10 text-[#C9D8EA]"}`}>
              {s}
            </li>
          ))}
        </ol>
      }
    >
      {step === 0 && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            create();
          }}
          className="flex flex-col gap-4"
        >
          <div>
            <h2 className="text-2xl font-bold">ফ্রি অ্যাকাউন্ট খুলুন</h2>
            <p className="text-[15px] text-muted">এক মিনিটের কাজ, কোনো টাকা লাগবে না।</p>
          </div>
          <Field id="su-name" label="আপনার নাম" value={name} onChange={setName} autoComplete="name" />
          <Field id="su-mail" label="ইমেইল" type="email" value={email} onChange={setEmail} autoComplete="email" placeholder="you@example.com" hint="এই ইমেইলে যাচাইয়ের কোড যাবে, পরে এটি দিয়েই লগইন করবেন।" />
          <Field id="su-pw" label="পাসওয়ার্ড" type="password" value={pw} onChange={setPw} autoComplete="new-password" hint="কমপক্ষে ৮ অক্ষর" />
          <ExamSelect />
          <label className="flex items-start gap-2.5 text-[15px]">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1 h-5 w-5 accent-[#124E84]" />
            <span>
              <Link href="/terms" className="font-semibold text-navy">
                শর্তাবলি
              </Link>{" "}
              আর{" "}
              <Link href="/privacy-policy" className="font-semibold text-navy">
                প্রাইভেসি পলিসি
              </Link>{" "}
              পড়েছি এবং মেনে নিচ্ছি
            </span>
          </label>
          <Msg text={msg?.text ?? null} ok={msg?.ok} />
          <button type="submit" disabled={busy || !name || !email || pw.length < 8 || !agree} className={`${btn.primary} h-12`}>
            {busy ? "অপেক্ষা করুন…" : "অ্যাকাউন্ট খুলুন"}
          </button>
          <OrLine />
          <GoogleButton text="signup_with" referral={referral} />
          <p className="text-center text-[15px] text-muted">
            আগে থেকেই অ্যাকাউন্ট আছে?{" "}
            <Link href="/login" className="font-semibold text-navy">
              লগইন করুন
            </Link>
          </p>
        </form>
      )}

      {step === 1 && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            verify();
          }}
          className="flex flex-col gap-4"
        >
          <div>
            <h2 className="text-2xl font-bold">ইমেইল যাচাই করুন</h2>
            <p className="text-[15px] text-muted">
              <strong className="text-ink">{email}</strong> এ একটি ৬ সংখ্যার কোড পাঠানো হয়েছে। ইমেইল না পেলে Spam বা Promotions ফোল্ডার দেখুন।
            </p>
          </div>
          <Field id="vf-code" label="কোড" value={code} onChange={setCode} autoComplete="one-time-code" />
          <Msg text={msg?.text ?? null} ok={msg?.ok} />
          <button type="submit" disabled={busy || code.length < 4} className={`${btn.primary} h-12`}>
            যাচাই করুন
          </button>
          <div className="flex gap-2">
            <button type="button" onClick={resend} disabled={busy} className={`${btn.ghost} flex-1`}>
              আবার পাঠান
            </button>
            <button type="button" onClick={() => setStep(2)} className={`${btn.ghost} flex-1`}>
              পরে করব
            </button>
          </div>
        </form>
      )}

      {step === 2 && (
        <div className="flex flex-col gap-4">
          <h2 className="text-2xl font-bold">অ্যাকাউন্ট চালু হয়েছে</h2>
          <p className="text-[15px] text-muted">
            স্বাগতম, {name}। {picked ? `আপনার ${picked.path[picked.path.length - 1]} এর প্রস্তুতি সাজানো হয়ে গেছে।` : "এবার আপনার পরীক্ষা বাছাই করে শুরু করুন।"}
          </p>
          <Link href="/dashboard" className={`${btn.primary} h-12`}>
            আমার ড্যাশবোর্ডে যান
          </Link>
          <Link href="/questions" className={btn.ghost}>
            প্রশ্ন ব্যাংক থেকে শুরু করুন
          </Link>
        </div>
      )}
    </AuthShell>
  );
}
