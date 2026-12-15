"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Avatar, card, Column, Pill, postForm } from "@/components/account/shared";
import { useAuth } from "@/components/auth/AuthProvider";
import { errorText, Field, Msg } from "@/components/auth/AuthUi";
import { RequireLogin } from "@/components/auth/RequireLogin";
import { useTrack } from "@/components/track/TrackProvider";
import { Icon, type IconName } from "@/components/ui/Icon";
import { btn, PageHead } from "@/components/ui/kit";
import { bn } from "@/lib/bn";
import { api } from "@/lib/client";
import type { TrackNode } from "@/lib/api";
import { label } from "@/lib/tracks";
import type { User } from "@/lib/types";

/** The full /me answer (UserResource) — lib/types User only lists what the header needs. */
type FullUser = User & {
  gender?: "male" | "female" | "other" | null;
  dob?: string | null;
  profession?: string | null;
  education_level?: string | null;
  education_subject?: string | null;
  cgpa?: number | null;
  address?: string | null;
  joined_at?: string | null;
};

const LEVELS: [string, string][] = [
  ["ssc", "এসএসসি"],
  ["hsc", "এইচএসসি"],
  ["diploma", "ডিপ্লোমা"],
  ["bachelor", "স্নাতক (অনার্স / বিএসসি)"],
  ["masters", "স্নাতকোত্তর"],
];
const GENDERS: [string, string][] = [
  ["male", "পুরুষ"],
  ["female", "নারী"],
  ["other", "অন্যান্য"],
];

export function ProfileView() {
  const { user } = useAuth();
  return (
    <RequireLogin title="প্রোফাইল দেখতে লগইন করুন">
      <PageHead icon="user" title="প্রোফাইল" sub="ব্যক্তিগত তথ্য, যোগ্যতা, পাসওয়ার্ড আর ই-মেইল যাচাই।" action={<Link href="/account" className={btn.ghost}>অ্যাকাউন্ট</Link>} />
      <Column>{user && <Editor key={user.id} />}</Column>
    </RequireLogin>
  );
}

function Section({ icon, title, note, children }: { icon: IconName; title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className={`${card} flex flex-col gap-4`}>
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy-soft text-navy">
          <Icon name={icon} size={19} />
        </span>
        <div className="flex flex-col">
          <h2 className="text-lg font-bold">{title}</h2>
          {note && <span className="text-[13px] leading-snug text-muted">{note}</span>}
        </div>
      </div>
      {children}
    </section>
  );
}

const select = "h-12 w-full rounded-xl border border-line bg-surface px-3 text-[16px] text-ink";

function Editor() {
  const { user: u0, refresh } = useAuth();
  const { groups, pick } = useTrack();
  const u = u0 as FullUser;
  const [name, setName] = useState(u.name ?? "");
  const [phone, setPhone] = useState(u.phone ?? "");
  const [profession, setProfession] = useState(u.profession ?? "");
  const [gender, setGender] = useState(u.gender ?? "");
  const [dob, setDob] = useState((u.dob ?? "").slice(0, 10));
  const [level, setLevel] = useState(u.education_level ?? "");
  const [subject, setSubject] = useState(u.education_subject ?? "");
  const [cgpa, setCgpa] = useState(u.cgpa != null ? String(u.cgpa) : "");
  const [trackId, setTrackId] = useState(u.preferred_track_id ? String(u.preferred_track_id) : "");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok?: boolean } | null>(null);
  const [avatarMsg, setAvatarMsg] = useState<{ text: string; ok?: boolean } | null>(null);
  const [uploading, setUploading] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  const checks = [name.trim(), phone.trim(), profession.trim(), gender, dob, level, subject.trim(), cgpa.trim(), u.avatar];
  const done = checks.filter(Boolean).length / checks.length;

  const upload = async (f: File | undefined) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) return setAvatarMsg({ text: "শুধু ছবি দিন।" });
    if (f.size > 2 * 1024 * 1024) return setAvatarMsg({ text: "ছবি ২MB এর বেশি হতে পারবে না।" });
    setUploading(true);
    setAvatarMsg(null);
    try {
      const form = new FormData();
      form.append("image", f, f.name);
      await postForm("me/avatar", form);
      await refresh();
      setAvatarMsg({ text: "ছবি বদলানো হয়েছে।", ok: true });
    } catch (e) {
      setAvatarMsg({ text: errorText(e) });
    } finally {
      setUploading(false);
    }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const tid = trackId ? Number(trackId) : null;
      await api("me", {
        method: "PUT",
        body: {
          name: name.trim(),
          phone: phone.trim() || null,
          profession: profession.trim() || null,
          gender: gender || null,
          dob: dob || null,
          education_level: level || null,
          education_subject: subject.trim() || null,
          cgpa: cgpa.trim() ? Number(cgpa) : null,
          preferred_track_id: tid,
        },
      });
      if (tid && tid !== u.preferred_track_id) pick(tid);
      await refresh();
      setMsg({ text: "প্রোফাইল সেভ হয়েছে।", ok: true });
    } catch (err) {
      setMsg({ text: errorText(err) });
    } finally {
      setBusy(false);
    }
  };

  const trackOptions = (n: TrackNode, depth = 0): React.ReactNode[] => [
    <option key={n.id} value={n.id}>
      {"  ".repeat(depth) + label(n)}
    </option>,
    ...(depth < 1 ? (n.children ?? []).flatMap((c) => trackOptions(c, depth + 1)) : []),
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="relative flex flex-col gap-5 overflow-hidden rounded-[28px] bg-deep p-6 text-white md:p-8">
        <div aria-hidden="true" className="absolute -right-28 -top-36 h-[360px] w-[360px] rounded-full bg-[radial-gradient(circle,rgba(76,150,220,.4),transparent_65%)]" />
        <div className="relative flex items-center gap-4">
          <button type="button" onClick={() => file.current?.click()} disabled={uploading} aria-label="ছবি বদলান" className="group relative shrink-0">
            <Avatar src={u.avatar} name={u.name} size={84} className="border-[3px] border-white" />
            <span className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-red text-white">
              {uploading ? <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : <Icon name="camera" size={15} />}
            </span>
          </button>
          <input ref={file} type="file" accept="image/*" className="hidden" onChange={(e) => (upload(e.target.files?.[0]), (e.target.value = ""))} />
          <div className="flex min-w-0 flex-col gap-0.5">
            <strong className="truncate text-2xl">{u.name}</strong>
            <span className="truncate text-sm text-[#C9D8EA]">{u.email}</span>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {u.is_premium ? <Pill tone="amber">প্রিমিয়াম সদস্য</Pill> : <Pill tone="ok">ফ্রি সদস্য</Pill>}
              {u.google_linked && <Pill tone="navy">Google যুক্ত</Pill>}
            </div>
          </div>
        </div>
        <div className="relative flex flex-col gap-1.5">
          <div className="flex items-center gap-3">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/20">
              <div className={`h-full rounded-full ${done >= 1 ? "bg-[#7BE0B0]" : "bg-[#FFC56B]"}`} style={{ width: `${done * 100}%` }} />
            </div>
            <span className="text-sm font-bold">{bn(Math.round(done * 100))}% সম্পূর্ণ</span>
          </div>
          {done < 1 && <span className="text-[13px] text-[#C9D8EA]">সব তথ্য দিলে সার্কুলারে “আপনি যোগ্য কিনা” নিজে থেকেই দেখাবে।</span>}
        </div>
        {avatarMsg && <span className={`relative text-sm ${avatarMsg.ok ? "text-[#7FE0A6]" : "text-[#FFB4BF]"}`}>{avatarMsg.text}</span>}
      </div>

      <VerifyEmail />

      <form onSubmit={save} className="flex flex-col gap-4">
        <Section icon="user" title="ব্যক্তিগত তথ্য">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field id="pf-name" label="নাম" value={name} onChange={setName} autoComplete="name" />
            <Field id="pf-phone" label="মোবাইল নম্বর (ঐচ্ছিক)" value={phone} onChange={setPhone} autoComplete="tel" hint="01XXXXXXXXX" />
            <Field id="pf-prof" label="পেশা / পড়াশোনা" value={profession} onChange={setProfession} />
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-bold">লিঙ্গ</span>
              <div role="radiogroup" aria-label="লিঙ্গ" className="flex gap-2">
                {GENDERS.map(([k, l]) => (
                  <button key={k} type="button" role="radio" aria-checked={gender === k} onClick={() => setGender(k)} className={`h-12 flex-1 rounded-xl border font-semibold ${gender === k ? "border-navy bg-navy text-surface" : "border-line bg-surface"}`}>
                    {l}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </Section>

        <Section icon="grad" title="শিক্ষা ও বয়স" note="সার্কুলারে বয়সসীমা আর শিক্ষাগত যোগ্যতা মিলিয়ে “আপনি যোগ্য কিনা” দেখাতে এগুলো লাগে।">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="pf-dob" className="text-sm font-bold">জন্ম তারিখ</label>
              <input id="pf-dob" type="date" value={dob} onChange={(e) => setDob(e.target.value)} min="1960-01-01" className={select} />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="pf-level" className="text-sm font-bold">সর্বোচ্চ শিক্ষাগত যোগ্যতা</label>
              <select id="pf-level" value={level} onChange={(e) => setLevel(e.target.value)} className={select}>
                <option value="">বেছে নিন</option>
                {LEVELS.map(([k, l]) => (
                  <option key={k} value={k}>{l}</option>
                ))}
              </select>
            </div>
            <Field id="pf-subject" label="বিষয়" value={subject} onChange={setSubject} placeholder="যেমন: CSE, EEE, হিসাববিজ্ঞান" />
            <Field id="pf-cgpa" label="সিজিপিএ" value={cgpa} onChange={setCgpa} placeholder="যেমন: 3.25" />
          </div>
        </Section>

        <Section icon="target" title="প্রস্তুতির ট্র্যাক" note="এই পরীক্ষা অনুযায়ী অ্যাপ আর ওয়েবে প্রশ্ন, সার্কুলার আর লাইভ পরীক্ষা সাজানো হয়।">
          <select id="pf-track" aria-label="প্রস্তুতির ট্র্যাক" value={trackId} onChange={(e) => setTrackId(e.target.value)} className={select}>
            <option value="">বেছে নিন</option>
            {groups.map((g) => (
              <optgroup key={g.key} label={g.name}>
                {g.cats.flatMap((c) => trackOptions(c))}
              </optgroup>
            ))}
          </select>
        </Section>

        <Msg text={msg?.text ?? null} ok={msg?.ok} />
        <button type="submit" disabled={busy || !name.trim()} className={`${btn.navy} h-12`}>
          {busy ? "সেভ হচ্ছে…" : "সেভ করুন"}
        </button>
      </form>

      <Password hasPassword={u.has_password} onDone={refresh} />

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-line bg-surface px-5 py-4">
        <span className="text-sm text-muted">আপনার তথ্য শুধু যোগ্যতা যাচাই আর অ্যাকাউন্টের জন্য ব্যবহার হয়।</span>
        <Link href="/delete-account" className="text-sm font-semibold text-brand">অ্যাকাউন্ট মুছে ফেলুন</Link>
      </div>
    </div>
  );
}

function Password({ hasPassword, onDone }: { hasPassword: boolean; onDone: () => Promise<void> }) {
  const [cur, setCur] = useState("");
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok?: boolean } | null>(null);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setMsg(null);
        try {
          await api("me/password", { method: "POST", body: hasPassword ? { current_password: cur, password: pw } : { password: pw } });
          setCur("");
          setPw("");
          await onDone();
          setMsg({ text: "পাসওয়ার্ড সেভ হয়েছে।", ok: true });
        } catch (err) {
          setMsg({ text: errorText(err) });
        } finally {
          setBusy(false);
        }
      }}
    >
      <Section icon="lock" title={hasPassword ? "পাসওয়ার্ড বদলান" : "পাসওয়ার্ড সেট করুন"} note={hasPassword ? undefined : "Google দিয়ে খুলেছেন? পাসওয়ার্ড দিলে ই-মেইল দিয়েও লগইন করতে পারবেন।"}>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {hasPassword && <Field id="pw-cur" label="বর্তমান পাসওয়ার্ড" type="password" value={cur} onChange={setCur} autoComplete="current-password" />}
          <Field id="pw-new" label="নতুন পাসওয়ার্ড" type="password" value={pw} onChange={setPw} autoComplete="new-password" hint="কমপক্ষে ৬ অক্ষর" />
        </div>
        <Msg text={msg?.text ?? null} ok={msg?.ok} />
        <button type="submit" disabled={busy || pw.length < 6 || (hasPassword && !cur)} className={`${btn.outline} self-start`}>
          পাসওয়ার্ড সেভ করুন
        </button>
      </Section>
    </form>
  );
}

function VerifyEmail() {
  const { user, refresh } = useAuth();
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok?: boolean } | null>(null);
  if (!user) return null;

  if (user.email_verified)
    return (
      <div className="flex items-center gap-3 rounded-[20px] border border-line bg-surface px-5 py-4">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-ok-soft text-ok">
          <Icon name="shield" size={19} />
        </span>
        <span className="flex flex-1 flex-col">
          <strong>ই-মেইল যাচাই করা আছে</strong>
          <span className="text-sm text-muted">{user.email}</span>
        </span>
        <Pill tone="ok">যাচাইকৃত</Pill>
      </div>
    );

  const send = async () => {
    setBusy(true);
    setMsg(null);
    try {
      await api("auth/verify-email/send", { method: "POST" });
      setSent(true);
      setMsg({ text: `${user.email} এ একটি কোড পাঠানো হয়েছে। ১০ মিনিটের মধ্যে কোডটি দিন।`, ok: true });
    } catch (e) {
      setMsg({ text: errorText(e) });
    } finally {
      setBusy(false);
    }
  };

  const verify = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      await api("auth/verify-email", { method: "POST", body: { code: code.trim() } });
      await refresh();
    } catch (err) {
      setMsg({ text: errorText(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="flex flex-col gap-3 rounded-[20px] border border-amber/40 bg-amber-soft p-5">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface text-amber">
          <Icon name="mail" size={19} />
        </span>
        <span className="flex flex-1 flex-col">
          <strong>ই-মেইল যাচাই করা হয়নি</strong>
          <span className="text-sm text-muted">যাচাই করলে পাসওয়ার্ড ভুলে গেলে সহজে ফেরত পাবেন।</span>
        </span>
        <button type="button" onClick={send} disabled={busy} className={btn.navy}>
          {sent ? "আবার পাঠান" : "কোড পাঠান"}
        </button>
      </div>
      {sent && (
        <form onSubmit={verify} className="flex gap-2">
          <label htmlFor="ve-code" className="sr-only">যাচাই কোড</label>
          <input id="ve-code" value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" placeholder="৬ অঙ্কের কোড" className="h-12 min-w-0 flex-1 rounded-xl border border-line bg-surface px-3.5 text-[18px] tracking-[0.3em] text-ink" />
          <button type="submit" disabled={busy || !code.trim()} className={`${btn.primary} h-12`}>
            যাচাই করুন
          </button>
        </form>
      )}
      <Msg text={msg?.text ?? null} ok={msg?.ok} />
    </section>
  );
}
