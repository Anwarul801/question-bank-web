"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { useTrack } from "@/components/track/TrackProvider";
import { label } from "@/lib/tracks";
import { btn } from "./btn";
import { Icon, type IconName } from "./Icon";

/** True inside the student portal (sidebar shell): page heads and bodies drop their own page frame. */
export const ShellCtx = createContext(false);
export const useInShell = () => useContext(ShellCtx);

/** Breadcrumb, title beside the timing marks of an OMR form, one line under it, an action and tabs — the top of every inner page. */
export function PageHead({
  title,
  sub,
  action,
  tabs,
  tab,
  onTab,
}: {
  /** Names the page kind for readers of the code; not drawn. */
  icon?: IconName;
  title: string;
  sub?: React.ReactNode;
  action?: React.ReactNode;
  tabs?: string[];
  tab?: number;
  onTab?: (i: number) => void;
}) {
  const { picked } = useTrack();
  const inShell = useInShell();
  if (inShell)
    return (
      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3.5">
            <span aria-hidden="true" className="timing-y w-3 shrink-0 self-stretch" />
            <div className="flex min-w-0 flex-col gap-0.5">
              <h1 className="text-[24px] font-bold leading-tight md:text-[28px]">{title}</h1>
              {sub && <p className="text-[15px] leading-normal text-muted">{sub}</p>}
            </div>
          </div>
          {action}
        </div>
        {tabs && (
          <div role="tablist" aria-label={`${title} এর ধরন`} className="flex gap-1 overflow-x-auto border-b border-line">
            {tabs.map((t, i) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={i === tab}
                onClick={() => onTab?.(i)}
                className={`h-11 shrink-0 border-b-[3px] px-4 text-[15px] font-semibold ${i === tab ? "border-print text-ink" : "border-transparent text-muted hover:text-ink"}`}
              >
                {t}
              </button>
            ))}
          </div>
        )}
      </section>
    );
  return (
    <section className="border-b border-line bg-surface">
      <div className="container-x flex flex-col gap-4 pt-6.5">
        <nav aria-label="অবস্থান" className="flex flex-wrap items-center gap-1.5 text-sm text-muted">
          <Link href="/" className="text-muted">
            হোম
          </Link>
          <span aria-hidden="true">›</span>
          <span className="font-semibold text-ink">{title}</span>
          {picked && (
            <>
              <span aria-hidden="true">›</span>
              <span>{picked.path[picked.path.length - 1]}</span>
            </>
          )}
        </nav>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <span aria-hidden="true" className="timing-y w-3 shrink-0 self-stretch" />
            <div className="flex min-w-0 flex-col gap-0.5">
              <h1 className="text-[30px] font-bold leading-tight md:text-[38px]">{title}</h1>
              {sub && <p className="text-base leading-normal text-muted">{sub}</p>}
            </div>
          </div>
          {action}
        </div>
        {tabs ? (
          <div role="tablist" aria-label={`${title} এর ধরন`} className="mt-1 flex flex-wrap gap-1">
            {tabs.map((t, i) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={i === tab}
                onClick={() => onTab?.(i)}
                className={`h-12 border-b-[3px] px-4 text-[15px] font-semibold ${i === tab ? "border-print text-ink" : "border-transparent text-muted hover:text-ink"}`}
              >
                {t}
              </button>
            ))}
          </div>
        ) : (
          <div className="h-2" />
        )}
      </div>
    </section>
  );
}

/** Left filter column; folds away on phones. */
export function FilterAside({ children, label: aria = "ফিল্টার" }: { children: React.ReactNode; label?: string }) {
  const [open, setOpen] = useState(false);
  const inShell = useInShell();
  return (
    <aside
      id="filters"
      aria-label={aria}
      className={`flex min-w-0 flex-col gap-3.5 rounded-xl border border-line bg-surface p-4.5 ${
        inShell ? "xl:sticky xl:top-24 xl:w-[280px] xl:shrink-0 xl:self-start" : "lg:sticky lg:top-24 lg:w-[290px] lg:shrink-0 lg:self-start"
      }`}
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={`flex h-[46px] items-center justify-between rounded-xl border border-line bg-bg px-3.5 font-semibold ${inShell ? "xl:hidden" : "lg:hidden"}`}
      >
        ফিল্টার {open ? "লুকান" : "দেখান"}
        <Icon name="chevron" size={16} stroke={2.4} className={open ? "rotate-180" : ""} />
      </button>
      <div className={`${open ? "flex" : "hidden"} flex-col gap-5 ${inShell ? "xl:flex" : "lg:flex"}`}>{children}</div>
    </aside>
  );
}

export function FilterBlock({ title, children, first }: { title: string; children: React.ReactNode; first?: boolean }) {
  return (
    <div className={`flex flex-col gap-2 ${first ? "" : "border-t border-line pt-4"}`}>
      <span className="text-sm font-bold">{title}</span>
      {children}
    </div>
  );
}

export function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`min-h-9 rounded-full border px-3 py-1.5 text-[13px] transition ${
        on ? "border-navy bg-navy font-semibold text-surface" : "border-line bg-surface hover:border-navy"
      }`}
    >
      {children}
    </button>
  );
}

/** "আপনার পরীক্ষা" select: the root categories, grouped job / admission. Changing it changes the whole site. */
export function ExamSelect() {
  const { groups, picked, pick } = useTrack();
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor="exam-pick" className="text-sm font-bold">
        আপনার পরীক্ষা
      </label>
      <select
        id="exam-pick"
        value={picked?.root.id ?? ""}
        onChange={(e) => pick(e.target.value ? Number(e.target.value) : null)}
        className="h-12 rounded-xl border border-line bg-surface px-3 text-[15px] text-ink"
      >
        <option value="">সব পরীক্ষা</option>
        {groups.map((g) => (
          <optgroup key={g.key} label={g.name}>
            {g.cats.map((c) => (
              <option key={c.id} value={c.id}>
                {label(c)}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
      <span className="text-[13px] leading-normal text-muted">পরীক্ষা বদলালে নিচের সব কিছু সেই অনুযায়ী বদলে যায়।</span>
    </div>
  );
}

export function LoginNote({ text = "লগইন করলে প্রতিটি টেস্টের স্কোর, ভুলের তালিকা আর অগ্রগতি সেভ থাকবে।" }: { text?: string }) {
  const path = usePathname();
  return (
    <div className="flex flex-col gap-2 rounded-2xl bg-navy-soft p-4">
      <strong className="text-[15px]">স্কোর সেভ রাখতে চান?</strong>
      <span className="text-sm leading-relaxed text-muted">{text}</span>
      <Link href={`/login?next=${encodeURIComponent(path)}`} className="flex h-11 items-center justify-center rounded-xl bg-navy font-semibold text-surface hover:text-surface">
        লগইন করুন
      </Link>
    </div>
  );
}

export function Empty({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2.5 rounded-xl border border-dashed border-line bg-surface px-6 py-12 text-center">
      <strong className="text-lg">{title}</strong>
      {sub && <span className="max-w-md text-[15px] text-muted">{sub}</span>}
      {action}
    </div>
  );
}

export function ErrorBox({ text: raw, onRetry }: { text: string; onRetry?: () => void }) {
  const path = usePathname();
  // A text with no Bangla in it is a raw English / script error ("Cannot read properties…"): never shown as is.
  const text = /[\u0980-\u09FF]/.test(raw) ? raw : "কিছু একটা সমস্যা হয়েছে, আবার চেষ্টা করুন।";
  // The API's daily reading limit (429): trying again does not help, signing in (guests) or tomorrow does.
  if (text.includes("প্রশ্ন দেখার সীমা শেষ"))
    return (
      <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-amber-soft px-4 py-3.5 text-[15px] font-semibold text-amber">
        <span className="min-w-0 flex-[1_1_240px]">{text}</span>
        {text.includes("লগইন") && (
          <Link href={`/login?next=${encodeURIComponent(path)}`} className={btn.navy}>
            লগইন করুন
          </Link>
        )}
      </div>
    );
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-brand-soft px-4 py-3.5 text-[15px] text-brand">
      {text}
      {text.includes("লগইন করুন") ? (
        <Link href={`/login?next=${encodeURIComponent(path)}`} className={btn.navy}>
          লগইন করুন
        </Link>
      ) : onRetry && (
        <button type="button" onClick={onRetry} className="h-10 rounded-lg border border-brand px-3.5 font-semibold">
          আবার চেষ্টা করুন
        </button>
      )}
    </div>
  );
}

export function Skeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div aria-busy="true" aria-label="লোড হচ্ছে" className="flex flex-col gap-3">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-28 animate-pulse rounded-xl border border-line bg-surface" />
      ))}
    </div>
  );
}

/** Two columns: filters on the left, content on the right. */
export function PageBody({ aside, children }: { aside?: React.ReactNode; children: React.ReactNode }) {
  if (useInShell())
    return (
      <div className="flex flex-col gap-6 pt-6 xl:flex-row">
        {aside}
        <div className="flex min-w-0 flex-1 flex-col gap-4">{children}</div>
      </div>
    );
  return (
    <div className="container-x pb-18 pt-7">
      <div className="flex flex-col gap-6 lg:flex-row">
        {aside}
        <div className="flex min-w-0 flex-1 flex-col gap-4">{children}</div>
      </div>
    </div>
  );
}

let mathjax: Promise<void> | null = null;
declare global {
  interface Window {
    MathJax?: { typesetPromise?: (els?: Element[]) => Promise<void>; startup?: { promise: Promise<void> } };
  }
}

/** HTML from the API (questions, answers, circulars). Loads MathJax only when the text has math. */
export function Html({ html, className = "" }: { html: string | null | undefined; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!html || !/\\\(|\\\[|\$\$/.test(html) || !ref.current) return;
    const el = ref.current;
    if (!mathjax) {
      mathjax = new Promise((resolve) => {
        window.MathJax = { startup: undefined } as Window["MathJax"];
        const s = document.createElement("script");
        s.src = "https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-chtml.js";
        s.async = true;
        s.onload = () => resolve();
        document.head.appendChild(s);
      });
    }
    mathjax.then(() => window.MathJax?.startup?.promise).then(() => window.MathJax?.typesetPromise?.([el]));
  }, [html]);
  if (!html) return null;
  return <div ref={ref} className={`rich ${className}`} dangerouslySetInnerHTML={{ __html: html }} />;
}

export { btn };
