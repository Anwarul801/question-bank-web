"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { errorText, Field, Msg } from "@/components/auth/AuthUi";
import { btn } from "@/components/ui/kit";
import { api, TOKEN_KEY } from "@/lib/client";

/** Account deletion on the web (Google Play asks for this link). */
export function DeleteAccountView() {
  const { user, ready, refresh } = useAuth();
  const router = useRouter();
  const [pw, setPw] = useState("");
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const del = async () => {
    setBusy(true);
    setMsg(null);
    try {
      await api("me", { method: "DELETE", body: user?.has_password ? { password: pw } : { confirm: "DELETE" } });
      localStorage.removeItem(TOKEN_KEY);
      await refresh();
      setDone(true);
    } catch (e) {
      setMsg(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container-x max-w-[640px] py-12">
      <div className="flex flex-col gap-4 rounded-[24px] border border-line bg-surface p-6 md:p-8">
        <h1 className="text-3xl font-bold">অ্যাকাউন্ট ডিলিট</h1>
        <p className="leading-relaxed text-muted">
          অ্যাকাউন্ট ডিলিট করলে আপনার নাম, ইমেইল, টেস্টের ফলাফল, পয়েন্ট আর সেভ করা তথ্য মুছে যাবে। এটি আর ফেরত আনা যাবে না। অ্যাপ থেকেও একই কাজ করা যায় (মেনু › প্রোফাইল › অ্যাকাউন্ট ডিলিট)।
        </p>
        {done ? (
          <>
            <Msg text="আপনার অ্যাকাউন্ট ডিলিট হয়েছে।" ok />
            <button type="button" onClick={() => router.push("/")} className={btn.navy}>
              হোমে যান
            </button>
          </>
        ) : !ready ? null : !user ? (
          <>
            <p className="text-[15px]">যে অ্যাকাউন্ট ডিলিট করতে চান, আগে সেটিতে লগইন করুন।</p>
            <Link href="/login" className={`${btn.navy} self-start`}>
              লগইন করুন
            </Link>
          </>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              del();
            }}
            className="flex flex-col gap-4"
          >
            <p className="text-[15px]">
              অ্যাকাউন্ট: <strong>{user.email}</strong>
            </p>
            {user.has_password ? (
              <Field id="del-pw" label="নিশ্চিত করতে পাসওয়ার্ড দিন" type="password" value={pw} onChange={setPw} autoComplete="current-password" />
            ) : (
              <Field id="del-confirm" label="নিশ্চিত করতে DELETE লিখুন" value={typed} onChange={setTyped} />
            )}
            <Msg text={msg} />
            <button type="submit" disabled={busy || (user.has_password ? !pw : typed !== "DELETE")} className="inline-flex h-12 items-center justify-center rounded-xl bg-brand font-semibold text-white disabled:opacity-50">
              {busy ? "অপেক্ষা করুন…" : "স্থায়ীভাবে ডিলিট করুন"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
