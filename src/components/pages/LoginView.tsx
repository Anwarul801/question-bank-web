"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { AuthShell, errorText, Field, GoogleButton, Msg, OrLine } from "@/components/auth/AuthUi";
import { btn } from "@/components/ui/kit";
import { api } from "@/lib/client";
import type { User } from "@/lib/types";

const POINTS = ["যেখানে থেমেছিলেন সেখান থেকে শুরু", "টেস্টের স্কোর, র‍্যাঙ্ক আর ভুলের তালিকা সেভ থাকে", "ওয়েবসাইট আর অ্যাপে একই অ্যাকাউন্ট", "লাইভ পরীক্ষায় অংশ নেওয়া আর সার্কুলার ফলো"];

type View = "login" | "forgot" | "reset";

export function LoginView() {
  const { signIn } = useAuth();
  const router = useRouter();
  const [view, setView] = useState<View>("login");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok?: boolean } | null>(null);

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

  const login = () =>
    run(async () => {
      const r = await api<{ token: string; user: User }>("auth/login", { method: "POST", body: { email, password: pw, device_name: "Web" } });
      signIn(r.token, r.user);
      router.push(nextPath());
    });

  const sendCode = () =>
    run(async () => {
      await api("auth/forgot-password", { method: "POST", body: { email } });
      setView("reset");
      setMsg({ text: `${email} এ একটি ৬ সংখ্যার কোড পাঠানো হয়েছে (অ্যাকাউন্ট থাকলে)। কোডটি ১০ মিনিট কাজ করবে।`, ok: true });
    });

  const reset = () =>
    run(async () => {
      const r = await api<{ token: string; user: User }>("auth/reset-password", { method: "POST", body: { email, code, password: pw } });
      signIn(r.token, r.user);
      router.push(nextPath());
    });

  return (
    <AuthShell title="আবার স্বাগতম" sub="লগইন করলে আপনার প্রস্তুতি যেখানে রেখেছিলেন সেখান থেকেই শুরু হবে।" points={POINTS}>
      {view === "login" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            login();
          }}
          className="flex flex-col gap-4"
        >
          <div>
            <h2 className="text-2xl font-bold">লগইন করুন</h2>
            <p className="text-[15px] text-muted">আপনার ইমেইল আর পাসওয়ার্ড দিন।</p>
          </div>
          <Field id="lg-mail" label="ইমেইল" type="email" value={email} onChange={setEmail} autoComplete="email" placeholder="you@example.com" />
          <Field id="lg-pw" label="পাসওয়ার্ড" type="password" value={pw} onChange={setPw} autoComplete="current-password" />
          <button type="button" onClick={() => setView("forgot")} className="self-end text-sm font-semibold text-navy">
            পাসওয়ার্ড ভুলে গেছেন?
          </button>
          <Msg text={msg?.text ?? null} ok={msg?.ok} />
          <button type="submit" disabled={busy || !email || !pw} className={`${btn.primary} h-12`}>
            {busy ? "অপেক্ষা করুন…" : "লগইন"}
          </button>
          <OrLine />
          <GoogleButton />
          <p className="text-center text-[15px] text-muted">
            অ্যাকাউন্ট নেই?{" "}
            <Link href="/register" className="font-semibold text-navy">
              ফ্রি অ্যাকাউন্ট খুলুন
            </Link>
            {" · "}
            <Link href="/questions" className="font-semibold text-navy">
              লগইন ছাড়াই শুরু করুন
            </Link>
          </p>
        </form>
      )}

      {view === "forgot" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendCode();
          }}
          className="flex flex-col gap-4"
        >
          <div>
            <h2 className="text-2xl font-bold">পাসওয়ার্ড রিসেট</h2>
            <p className="text-[15px] text-muted">যে ইমেইলে অ্যাকাউন্ট খুলেছিলেন সেটি লিখুন। সেখানে একটি কোড যাবে।</p>
          </div>
          <Field id="fg-mail" label="ইমেইল" type="email" value={email} onChange={setEmail} autoComplete="email" placeholder="you@example.com" />
          <Msg text={msg?.text ?? null} ok={msg?.ok} />
          <button type="submit" disabled={busy || !email} className={`${btn.primary} h-12`}>
            কোড পাঠান
          </button>
          <button type="button" onClick={() => setView("login")} className={btn.ghost}>
            লগইনে ফিরে যান
          </button>
        </form>
      )}

      {view === "reset" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            reset();
          }}
          className="flex flex-col gap-4"
        >
          <div>
            <h2 className="text-2xl font-bold">নতুন পাসওয়ার্ড দিন</h2>
            <p className="text-[15px] text-muted">ইমেইলে আসা কোড আর নতুন পাসওয়ার্ড লিখুন। ইমেইল না পেলে Spam বা Promotions ফোল্ডার দেখুন।</p>
          </div>
          <Field id="rs-code" label="৬ সংখ্যার কোড" value={code} onChange={setCode} autoComplete="one-time-code" />
          <Field id="rs-pw" label="নতুন পাসওয়ার্ড" type="password" value={pw} onChange={setPw} autoComplete="new-password" hint="কমপক্ষে ৮ অক্ষর" />
          <Msg text={msg?.text ?? null} ok={msg?.ok} />
          <button type="submit" disabled={busy || !code || pw.length < 8} className={`${btn.primary} h-12`}>
            পাসওয়ার্ড বদলান
          </button>
          <div className="flex gap-2">
            <button type="button" onClick={sendCode} disabled={busy} className={`${btn.ghost} flex-1`}>
              আবার কোড পাঠান
            </button>
            <button type="button" onClick={() => setView("login")} className={`${btn.ghost} flex-1`}>
              লগইনে ফিরে যান
            </button>
          </div>
        </form>
      )}
    </AuthShell>
  );
}

/** Where to go after login: ?next=/some/page (same site only), else the dashboard. */
function nextPath() {
  try {
    const n = new URLSearchParams(window.location.search).get("next");
    if (n?.startsWith("/")) {
      const u = new URL(n, location.origin); // also catches "/\\evil.com"
      if (u.origin === location.origin) return u.pathname + u.search + u.hash;
    }
  } catch {
    /* ignore */
  }
  return "/dashboard";
}
