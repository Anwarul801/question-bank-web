"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Bubble, type BubbleState } from "@/components/omr/Sheet";
import { Html } from "@/components/ui/kit";
import { Icon, type IconName } from "@/components/ui/Icon";
import { bn } from "@/lib/bn";
import { api } from "@/lib/client";
import { SITE } from "@/lib/site";
import type { Question, SubjectRow, TrackDetail } from "@/lib/types";

// Small pieces the tools share (the app's tools_screens.dart / extra_screens.dart helpers).

const LETTERS: Record<string, string> = { a: "ক", b: "খ", c: "গ", d: "ঘ", e: "ঙ" };
/** Option key → Bangla letter (a → ক). */
export const letter = (key: string) => LETTERS[key.toLowerCase()] ?? key;

/** 2.75 → "২.৭৫", 3 → "৩", -0.5 → "-০.৫" */
export const num2 = (n: number) => bn(String(Number(n.toFixed(2))));

/** 125 → "০২:০৫" */
export const clock = (s: number) => {
  const m = Math.floor(Math.max(0, s) / 60);
  const r = Math.max(0, s) % 60;
  return bn(`${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`);
};

const MONTHS = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
/** "2026-12-15" → "১৫ ডিসেম্বর ২০২৬" */
export function bnDate(ymd: string) {
  const [y, m, d] = ymd.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return ymd;
  return `${bn(d)} ${MONTHS[m - 1]} ${bn(y)}`;
}

export const subjectName = (s: { name: string; name_bn?: string | null }) => (s.name_bn?.trim() ? s.name_bn : s.name);
/** Where a subject is studied (the app's /study/subject/{id}?type=mcq). */
export const subjectLink = (s: { id: number; name: string; name_bn?: string | null }) =>
  `/practice?subject_id=${s.id}&title=${encodeURIComponent(subjectName(s))}`;

/** Subjects of a track with question counts (GET tracks/{id}). `null` while loading. */
export function useTrackSubjects(trackId: number | null) {
  const [state, setState] = useState<{ id: number | null; list: SubjectRow[] | null; error: string | null }>({ id: null, list: null, error: null });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let live = true;
    if (!trackId) return;
    api<TrackDetail>(`tracks/${trackId}`)
      .then((t) => live && setState({ id: trackId, list: t.subjects ?? [], error: null }))
      .catch((e: Error) => live && setState({ id: trackId, list: null, error: e.message }));
    return () => {
      live = false;
    };
  }, [trackId, tick]);
  const fresh = state.id === trackId;
  return {
    subjects: !trackId ? [] : fresh ? state.list : null,
    error: fresh ? state.error : null,
    retry: () => {
      setState({ id: null, list: null, error: null });
      setTick((t) => t + 1);
    },
  };
}

/**
 * Random MCQs from `practice`. The server gives at most 50 a call, so a bigger set (OMR 80 / 100) is fetched in
 * batches without repeats; stops early when the bank runs out. Only questions with options and an answer.
 */
export async function practiceSet(filters: Record<string, string | number | null | undefined>, count: number): Promise<Question[]> {
  const out = new Map<number, Question>();
  for (let tries = 0; out.size < count && tries < Math.ceil(count / 50) + 2; tries++) {
    const data = await api<Question[]>("practice", { query: { ...filters, type: "mcq", count: Math.min(50, Math.max(1, count - out.size)) } });
    const before = out.size;
    for (const q of data ?? []) if (q.options?.length && q.correct != null && !out.has(q.id)) out.set(q.id, q);
    if (out.size === before) break; // nothing new: the bank has no more
  }
  return [...out.values()].slice(0, count);
}

/** Dark navy banner at the top of a tool (the app's HeroCard). */
export function Hero({ title, sub, icon, children }: { title?: string; sub?: React.ReactNode; icon?: IconName; children?: React.ReactNode }) {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-deep p-6 text-white md:p-7">
      <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-white/[0.06]" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 right-24 h-48 w-48 rounded-full bg-white/[0.04]" />
      <div className="relative flex flex-col gap-4">
        {(title || icon) && (
          <div className="flex items-center gap-4">
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              {title && <strong className="text-xl md:text-2xl">{title}</strong>}
              {sub && <span className="text-[14px] leading-relaxed text-white/80">{sub}</span>}
            </div>
            {icon && (
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-[#FFC56B]">
                <Icon name={icon} size={28} />
              </span>
            )}
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

/** Big number + label on the hero. */
export function HeroStat({ value, label, accent }: { value: React.ReactNode; label: string; accent?: boolean }) {
  return (
    <div className="flex flex-1 flex-col items-center gap-0.5 rounded-2xl bg-white/[0.07] px-2 py-3 text-center">
      <span className={`text-2xl font-bold tabular-nums md:text-[28px] ${accent ? "text-[#FFC56B]" : "text-white"}`}>{value}</span>
      <span className="text-[12.5px] text-white/75">{label}</span>
    </div>
  );
}

export function Bar({ value, tone = "bg-ok", className = "h-2" }: { value: number; tone?: string; className?: string }) {
  return (
    <div className={`w-full overflow-hidden rounded-full bg-line ${className}`}>
      <div className={`h-full rounded-full ${tone} transition-[width] duration-500`} style={{ width: `${Math.round(Math.min(1, Math.max(0, value)) * 100)}%` }} />
    </div>
  );
}

/** Segmented control. */
export function Seg({ labels, value, onChange, className = "" }: { labels: string[]; value: number; onChange: (i: number) => void; className?: string }) {
  return (
    <div role="tablist" className={`flex gap-1 rounded-2xl border border-line bg-bg p-1 ${className}`}>
      {labels.map((l, i) => (
        <button
          key={l}
          type="button"
          role="tab"
          aria-selected={i === value}
          onClick={() => onChange(i)}
          className={`h-10 flex-1 rounded-xl px-3 text-[14px] font-semibold transition ${i === value ? "bg-surface text-navy shadow-sm" : "text-muted hover:text-ink"}`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

/** A square choice (counts, negative marks, grades). */
export function ChoiceBox({ on, onClick, children, className = "" }: { on: boolean; onClick: () => void; children: React.ReactNode; className?: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`flex h-12 items-center justify-center rounded-xl border px-3 text-[15px] font-semibold transition ${
        on ? "border-navy bg-navy text-surface" : "border-line bg-surface hover:border-navy"
      } ${className}`}
    >
      {children}
    </button>
  );
}

/** right: the learner's own right pick · correct: the right answer they did not pick */
type OptState = "plain" | "selected" | "right" | "correct" | "wrong";
const BUBBLE: Record<OptState, BubbleState> = { plain: "empty", selected: "ink", right: "right", correct: "key", wrong: "wrong" };

export function OptionRow({ k, html, state, onClick, badge }: { k: string; html: string; state: OptState; onClick?: () => void; badge?: React.ReactNode }) {
  const look: Record<OptState, string> = {
    plain: "border-line bg-surface",
    selected: "border-navy bg-navy-soft",
    right: "border-ok bg-ok-soft",
    correct: "border-ok bg-surface",
    wrong: "border-brand bg-brand-soft",
  };
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      className={`relative flex w-full items-start gap-3 rounded-lg border px-3.5 py-3 text-left transition enabled:hover:border-navy disabled:cursor-default ${look[state]}`}
    >
      <span className="mt-0.5">
        <Bubble label={letter(k)} state={BUBBLE[state]} size={28} />
      </span>
      <span className="min-w-0 flex-1 pt-0.5 text-[15.5px] leading-relaxed">
        <Html html={html} />
      </span>
      {badge}
    </button>
  );
}

/**
 * One MCQ for the tools (OMR paper, discussion). `selected` is the learner's pick; `reveal` shows the right answer
 * and the explanation; `onPick` makes the options tappable.
 */
export function McqCard({ q, no, selected, reveal, onPick, showMissed }: { q: Question; no: number; selected?: string | null; reveal?: boolean; onPick?: (key: string) => void; showMissed?: boolean }) {
  const [exp, setExp] = useState(false);
  return (
    <article className={`flex flex-col gap-3.5 rounded-xl border bg-surface p-5 ${reveal && showMissed && !selected ? "border-dashed border-amber" : "border-line"}`}>
      <div className="flex flex-wrap items-center gap-2 text-[13px]">
        <span className="font-bold text-navy">প্রশ্ন {bn(no)}</span>
        {q.subject && <span className="rounded-md bg-navy-soft px-2 py-0.5 text-navy">{q.subject.name}</span>}
        {reveal && selected && (
          <span className={`rounded-md px-2 py-0.5 font-semibold ${selected === q.correct ? "bg-ok-soft text-ok" : "bg-brand-soft text-brand"}`}>
            {selected === q.correct ? "সঠিক" : "ভুল"}
          </span>
        )}
        {reveal && showMissed && !selected && <span className="rounded-md bg-amber-soft px-2 py-0.5 font-semibold text-amber">উত্তর দেননি</span>}
        {q.is_cancelled && <span className="rounded-md bg-brand-soft px-2 py-0.5 text-brand">প্রশ্নটি বাতিল</span>}
      </div>
      <div className="text-[17px] font-semibold leading-relaxed">
        <Html html={q.text} />
      </div>
      {q.image && (
        // eslint-disable-next-line @next/next/no-img-element -- image from the API host
        <img src={q.image} alt="" className="max-h-72 max-w-full rounded-lg" />
      )}
      <div className="flex flex-col gap-2">
        {q.options.map((o) => {
          const state: OptState = reveal
            ? o.key === q.correct
              ? o.key === selected || (!selected && !showMissed)
                ? "right"
                : "correct"
              : o.key === selected
                ? "wrong"
                : "plain"
            : o.key === selected
              ? "selected"
              : "plain";
          return <OptionRow key={o.key} k={o.key} html={o.text} state={state} onClick={onPick ? () => onPick(o.key) : undefined} />;
        })}
      </div>
      {reveal && q.explanation && (
        <div className="flex flex-col gap-2">
          <button type="button" onClick={() => setExp(!exp)} className="flex items-center gap-1.5 self-start text-sm font-semibold text-navy">
            <Icon name="open" size={16} />
            {exp ? "ব্যাখ্যা লুকান" : "ব্যাখ্যা দেখুন"}
          </button>
          {exp && (
            <div className="rounded-2xl bg-bg p-4 text-[15px] leading-relaxed">
              <Html html={q.explanation} />
            </div>
          )}
        </div>
      )}
    </article>
  );
}

/** Centered confirm dialog. */
export function Confirm({
  open,
  title,
  text,
  yes,
  no = "ফিরে যান",
  onYes,
  onNo,
}: {
  open: boolean;
  title: string;
  text?: string;
  yes: string;
  no?: string;
  onYes: () => void;
  onNo: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onNo();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onNo]);
  if (!open) return null;
  return (
    <div role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]" onClick={onNo}>
      <div className="flex w-full max-w-[400px] flex-col gap-3 rounded-2xl border border-line bg-surface p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <strong className="text-xl">{title}</strong>
        {text && <p className="text-[15px] leading-relaxed text-muted">{text}</p>}
        <div className="mt-2 flex justify-end gap-2">
          <button type="button" onClick={onNo} className="inline-flex h-11 items-center rounded-xl border border-line px-4 font-semibold">
            {no}
          </button>
          <button type="button" onClick={onYes} className="inline-flex h-11 items-center rounded-xl bg-navy px-4.5 font-semibold text-surface">
            {yes}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Short message at the bottom of the screen; disappears by itself. */
export function useToast() {
  const [msg, setMsg] = useState<{ text: string; error?: boolean; at: number } | null>(null);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 2600);
    return () => clearTimeout(t);
  }, [msg]);
  const node = msg ? (
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
      <span className={`rounded-xl px-4 py-3 text-[14.5px] font-semibold shadow-xl ${msg.error ? "bg-brand text-white" : "bg-ink text-surface"}`}>{msg.text}</span>
    </div>
  ) : null;
  return { show: (text: string, error?: boolean) => setMsg({ text, error, at: Date.now() }), node };
}

// ---- Telegram ------------------------------------------------------------------------------

let telegramCache: Promise<string> | null = null;

function normaliseTelegram(v: unknown) {
  if (typeof v !== "string" || !v.trim() || v.trim() === "#") return "";
  const s = v.trim();
  if (s.startsWith("http")) return s;
  return s.startsWith("@") ? `https://t.me/${s.slice(1)}` : `https://${s}`;
}

/** The group link: site settings (config → support.telegram) when set, otherwise NEXT_PUBLIC_TELEGRAM_URL. "" = not yet. */
export function useTelegramUrl() {
  const [url, setUrl] = useState(() => normaliseTelegram(SITE.telegram));
  useEffect(() => {
    telegramCache ??= api<{ support?: { telegram?: string } }>("config")
      .then((c) => normaliseTelegram(c?.support?.telegram) || normaliseTelegram(SITE.telegram))
      .catch(() => normaliseTelegram(SITE.telegram));
    let live = true;
    telegramCache.then((u) => live && setUrl(u));
    return () => {
      live = false;
    };
  }, []);
  return url;
}

export function TelegramCard() {
  const url = useTelegramUrl();
  const inner = (
    <>
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-[#229ED9]">
        <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="currentColor">
          <path d="M21.9 4.3 18.7 19.4c-.2 1.1-.9 1.3-1.8.8l-4.9-3.6-2.4 2.3c-.3.3-.5.5-1 .5l.4-5 9.1-8.2c.4-.4-.1-.6-.6-.2L6.2 13.1 1.4 11.6c-1-.3-1.1-1 .2-1.5L20.5 2.9c.9-.3 1.7.2 1.4 1.4z" />
        </svg>
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <strong className="text-[17px]">টেলিগ্রাম গ্রুপে যোগ দিন</strong>
        <span className="text-[13.5px] leading-snug text-white/90">{url ? "সমস্যা জানান, প্রশ্ন করুন, সবাই মিলে উত্তর মিলিয়ে নিন" : "টেলিগ্রাম গ্রুপের লিংক শীঘ্রই যোগ হবে।"}</span>
      </span>
      {url && <span className="shrink-0 rounded-full bg-white px-3.5 py-1.5 text-[13px] font-bold text-[#229ED9]">যোগ দিন</span>}
    </>
  );
  const cls = "flex items-center gap-3.5 rounded-xl bg-linear-to-br from-[#2AABEE] to-[#1E88C8] p-4.5 text-white hover:text-white";
  return url ? (
    <a href={url} target="_blank" rel="noopener noreferrer" className={cls}>
      {inner}
    </a>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

/** Row card used in lists (subjects, papers). */
export function RowLink({ href, icon, title, sub, trailing, toneClass = "bg-navy-soft text-navy" }: { href: string; icon: IconName; title: React.ReactNode; sub?: React.ReactNode; trailing?: React.ReactNode; toneClass?: string }) {
  return (
    <Link href={href} className="group flex items-center gap-3.5 rounded-xl border border-line bg-surface p-4 text-ink transition hover:border-navy hover:text-ink hover:shadow-sm">
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${toneClass}`}>
        <Icon name={icon} size={21} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <strong className="truncate text-[15.5px]">{title}</strong>
        {sub && <span className="text-[13px] text-muted">{sub}</span>}
      </span>
      {trailing ?? <Icon name="chevRight" size={18} className="text-muted transition group-hover:translate-x-0.5" />}
    </Link>
  );
}

export function SectionTitle({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mt-3 flex items-center justify-between gap-3">
      <h2 className="text-lg font-bold">{children}</h2>
      {action}
    </div>
  );
}
