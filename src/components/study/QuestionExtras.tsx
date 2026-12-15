"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon } from "@/components/ui/Icon";
import { bn } from "@/lib/bn";
import { api, apiPage } from "@/lib/client";

// "ভুল জানান" and the comment thread under a question (POST questions/{id}/report, GET/POST questions/{id}/comments).

const REASONS: [string, string][] = [
  ["wrong_answer", "উত্তর ভুল"],
  ["question_typo", "প্রশ্নে বানান ভুল"],
  ["option_typo", "অপশনে বানান ভুল"],
  ["both", "উভয়ই (প্রশ্ন + অপশন)"],
  ["other", "অন্যান্য"],
];

function LoginLine({ text }: { text: string }) {
  const path = usePathname();
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-bg px-3.5 py-3 text-sm">
      <span className="text-muted">{text}</span>
      <Link
        href={`/login?next=${encodeURIComponent(path)}`}
        className="inline-flex h-9 items-center rounded-lg bg-navy px-3.5 text-sm font-semibold text-surface hover:text-surface"
      >
        লগইন করুন
      </Link>
    </div>
  );
}

/** Inline "ভুল জানান" form. */
export function ReportPanel({ id, onClose }: { id: number; onClose: () => void }) {
  const { user } = useAuth();
  const [reason, setReason] = useState("wrong_answer");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api(`questions/${id}/report`, { method: "POST", body: { reason, details: details.trim() || null, source_type: "web" } });
      setDone(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-amber/30 bg-amber-soft/60 p-4">
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-soft text-amber">
          <Icon name="flag" size={18} />
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <strong className="text-[15px]">ভুল জানান</strong>
          <span className="text-[13px] text-muted">ঠিক করে দিলে সবাই উপকৃত হবে, আর আপনি পয়েন্ট পাবেন।</span>
        </div>
        <button type="button" aria-label="বন্ধ করুন" onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-surface">
          <Icon name="close" size={16} />
        </button>
      </div>
      {!user ? (
        <LoginLine text="ভুল জানাতে লগইন করুন।" />
      ) : done ? (
        <p role="status" className="flex items-center gap-2 rounded-xl bg-ok-soft px-3.5 py-3 text-sm font-semibold text-ok">
          <Icon name="check" size={16} stroke={3} />
          রিপোর্ট জমা হয়েছে। ঠিক হলে আপনি পয়েন্ট পাবেন। ধন্যবাদ!
        </p>
      ) : (
        <form onSubmit={send} className="flex flex-col gap-3">
          <div role="radiogroup" aria-label="কী ভুল" className="flex flex-wrap gap-1.5">
            {REASONS.map(([k, t]) => (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={reason === k}
                onClick={() => setReason(k)}
                className={`min-h-9 rounded-full border px-3 py-1.5 text-[13px] transition ${
                  reason === k ? "border-navy bg-navy font-semibold text-surface" : "border-line bg-surface hover:border-navy"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <label htmlFor={`rep-${id}`} className="sr-only">
            বিস্তারিত
          </label>
          <textarea
            id={`rep-${id}`}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            maxLength={1000}
            rows={3}
            placeholder="সঠিক উত্তর / বিস্তারিত (ঐচ্ছিক)"
            className="w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-[15px] text-ink outline-none focus:border-navy"
          />
          {error && <p className="text-sm font-semibold text-brand">{error}</p>}
          <div className="flex justify-end">
            <button type="submit" disabled={busy} className="inline-flex h-10 items-center gap-2 rounded-xl bg-navy px-4 text-sm font-semibold text-surface disabled:opacity-60">
              <Icon name="arrow" size={16} stroke={2.4} />
              {busy ? "পাঠানো হচ্ছে…" : "পাঠান"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

type Comment = {
  id: number;
  body: string;
  likes: number;
  created_at: string | null;
  author: { name: string | null; is_staff: boolean };
  replies?: Comment[];
};

const when = (iso: string | null) => {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleDateString("bn-BD", { day: "numeric", month: "short", year: "numeric" });
  } catch {
    return "";
  }
};

function CommentRow({ c, reply }: { c: Comment; reply?: boolean }) {
  const name = c.author.name || "শিক্ষার্থী";
  return (
    <div className={`flex gap-3 ${reply ? "ml-11 mt-2" : ""}`}>
      <span
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${c.author.is_staff ? "bg-ok-soft text-ok" : "bg-navy-soft text-navy"}`}
      >
        {name.slice(0, 1)}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 rounded-2xl bg-bg px-3.5 py-2.5">
        <span className="flex flex-wrap items-center gap-1.5 text-[13px]">
          <strong>{name}</strong>
          {c.author.is_staff && <span className="rounded-md bg-ok-soft px-1.5 py-px text-[11px] font-semibold text-ok">টিম</span>}
          <span className="text-muted">{when(c.created_at)}</span>
        </span>
        <p className="whitespace-pre-line text-[14.5px] leading-relaxed">{c.body}</p>
      </div>
    </div>
  );
}

/** The comment thread: approved comments with replies, and a box to add one (login). */
export function CommentsPanel({ id }: { id: number }) {
  const { user } = useAuth();
  const [list, setList] = useState<Comment[] | null>(null);
  const [page, setPage] = useState(1);
  const [last, setLast] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [postError, setPostError] = useState<string | null>(null);

  const load = (p: number) => {
    setError(null);
    apiPage<Comment>(`questions/${id}/comments`, { query: { page: p, per_page: 10 } })
      .then((r) => {
        setList((cur) => (p === 1 ? r.data : [...(cur ?? []), ...r.data]));
        setPage(p);
        setLast(r.meta?.last_page ?? 1);
      })
      .catch((e: Error) => {
        setError(e.message);
        setList((cur) => cur ?? []);
      });
  };

  useEffect(() => {
    load(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once per question
  }, [id]);

  const post = async (e: React.FormEvent) => {
    e.preventDefault();
    if (body.trim().length < 2) return setPostError("একটু বিস্তারিত লিখুন।");
    setBusy(true);
    setPostError(null);
    try {
      await api(`questions/${id}/comments`, { method: "POST", body: { body: body.trim() } });
      setBody("");
      setSent(true);
    } catch (err) {
      setPostError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4">
      <strong className="flex items-center gap-2 text-[15px]">
        <Icon name="chat" size={18} className="text-navy" />
        আলোচনা
      </strong>
      {list === null ? (
        <div className="h-14 animate-pulse rounded-xl bg-bg" aria-busy="true" aria-label="লোড হচ্ছে" />
      ) : (
        <>
          {error && <p className="text-sm text-brand">{error}</p>}
          {!error && list.length === 0 && <p className="text-sm text-muted">এখনো কেউ মন্তব্য করেননি। প্রশ্ন বা ব্যাখ্যা নিয়ে কিছু বলার থাকলে প্রথম আপনিই লিখুন।</p>}
          <div className="flex flex-col gap-3">
            {list.map((c) => (
              <div key={c.id}>
                <CommentRow c={c} />
                {c.replies?.map((r) => <CommentRow key={r.id} c={r} reply />)}
              </div>
            ))}
          </div>
          {page < last && (
            <button type="button" onClick={() => load(page + 1)} className="self-start text-sm font-semibold text-navy">
              আরও মন্তব্য দেখুন
            </button>
          )}
        </>
      )}
      {!user ? (
        <LoginLine text="মন্তব্য করতে লগইন করুন।" />
      ) : sent ? (
        <p role="status" className="rounded-xl bg-ok-soft px-3.5 py-3 text-sm font-semibold text-ok">
          মন্তব্য জমা হয়েছে, যাচাইয়ের পর সবাই দেখতে পাবে।{" "}
          <button type="button" onClick={() => setSent(false)} className="underline">
            আরেকটি লিখুন
          </button>
        </p>
      ) : (
        <form onSubmit={post} className="flex flex-col gap-2">
          <label htmlFor={`cm-${id}`} className="sr-only">
            মন্তব্য
          </label>
          <textarea
            id={`cm-${id}`}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            maxLength={2000}
            rows={2}
            placeholder="আপনার মন্তব্য বা প্রশ্ন লিখুন…"
            className="w-full rounded-xl border border-line bg-bg px-3.5 py-2.5 text-[15px] text-ink outline-none focus:border-navy"
          />
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-muted">{body.length ? `${bn(body.length)}/${bn(2000)}` : "যাচাইয়ের পর প্রকাশ হবে"}</span>
            <button type="submit" disabled={busy} className="inline-flex h-10 items-center gap-2 rounded-xl bg-navy px-4 text-sm font-semibold text-surface disabled:opacity-60">
              {busy ? "পাঠানো হচ্ছে…" : "মন্তব্য করুন"}
            </button>
          </div>
          {postError && <p className="text-sm font-semibold text-brand">{postError}</p>}
        </form>
      )}
    </div>
  );
}
