"use client";

import Link from "next/link";
import { useContext, useEffect, useState } from "react";
import { LevelPill, LEVELS, PART_COLORS, PercentRing, SectionBar, StudyLinks, SyllabusKind } from "@/components/study/syllabus";
import { Icon } from "@/components/ui/Icon";
import { btn, Chip, Empty, ErrorBox, PageBody, PageHead, Skeleton } from "@/components/ui/kit";
import { bn } from "@/lib/bn";
import { api } from "@/lib/client";
import type { OfficialSyllabus, SyllabusDetail, SyllabusSubject, SyllabusTopic } from "@/lib/types";

/**
 * One post's syllabus & question analysis (app SyllabusScreen): official syllabus and marks, how its past
 * papers split by section, then every subject → topic → sub-topic with how often it came, an importance
 * level and links to read / test it. id = a track id or "all"; post = one post kind within the track.
 */
export function SyllabusView({ id, post, title }: { id: string; post?: string | null; title?: string | null }) {
  const [data, setData] = useState<SyllabusDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [run, setRun] = useState(0);
  const [importantOnly, setImportantOnly] = useState(false);
  const [part, setPart] = useState(0);
  const [open, setOpen] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    let off = false;
    setData(null);
    setError(null);
    api<SyllabusDetail>(`syllabus/${id}`, { query: { post } })
      .then((d) => !off && setData(d))
      .catch((e: Error) => !off && setError(e.message));
    return () => {
      off = true;
    };
  }, [id, post, run]);

  const toggle = (k: string) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(k)) n.delete(k);
      else n.add(k);
      return n;
    });

  const ranked = (data?.papers ?? 0) > 0;
  const subjects = (data?.subjects ?? []).filter((s) => !importantOnly || s.level === "high" || s.topics.some((t) => t.level === "high"));
  const officials = data ? (data.officials.length ? data.officials : data.official ? [{ ...data.official, track_id: 0, name: null }] : []) : [];
  const official = officials[Math.min(part, Math.max(0, officials.length - 1))];
  const name = data?.name ?? title ?? "সিলেবাস";

  return (
    <SyllabusKind.Provider value={official?.kind ?? null}>
      <PageHead
        icon="chart"
        title={name}
        sub={data?.post ? `${data.post.track}: পদভিত্তিক সিলেবাস ও প্রশ্ন বিশ্লেষণ` : "সিলেবাস ও প্রশ্ন বিশ্লেষণ"}
        action={
          <div className="flex flex-wrap gap-2">
            {ranked && id !== "all" && (
              <Link href={`/prep?track=${id}${post ? `&post=${post}` : ""}`} className={btn.primary}>
                রুটিন ও মডেল টেস্ট
              </Link>
            )}
            <Link href="/syllabus" className={btn.ghost}>
              সব পদ
            </Link>
          </div>
        }
      />
      <PageBody>
        <div className="mx-auto flex w-full max-w-[920px] flex-col gap-4">
          {error && <ErrorBox text={error} onRetry={() => setRun(run + 1)} />}
          {!data && !error && <Skeleton rows={4} />}

          {data && (
            <>
              {officials.length > 1 && (
                <div role="tablist" aria-label="অংশ" className="flex gap-1.5 overflow-x-auto pb-1">
                  {officials.map((o, i) => (
                    <Chip key={`${o.track_id}-${i}`} on={i === part} onClick={() => setPart(i)}>
                      {o.name ?? `অংশ ${bn(i + 1)}`}
                    </Chip>
                  ))}
                </div>
              )}
              {official && <Official o={official} name={official.name && official.name !== title ? official.name : null} ranked={ranked} />}

              {!ranked ? (
                <p className="rounded-2xl bg-bg px-4 py-3 text-sm leading-relaxed text-muted">
                  এই পদের বিগত প্রশ্নপত্র যোগ হলে কোন টপিক থেকে কত প্রশ্ন আসে ও কোনটা কতটা গুরুত্বপূর্ণ, তা এখানে দেখাবে। নিচে বিষয় ও টপিক ধরে পড়ুন।
                </p>
              ) : (
                <>
                  <div className="relative overflow-hidden rounded-2xl bg-deep p-6 text-white">
                    <span aria-hidden="true" className="pointer-events-none absolute -right-12 -top-14 h-44 w-44 rounded-full bg-white/5" />
                    <strong className="relative block text-lg">{official ? "বিগত প্রশ্নে কোন অংশ থেকে কত এসেছে" : "প্রশ্ন কোন অংশ থেকে আসে"}</strong>
                    <span className="relative mt-0.5 block text-sm text-white/75">
                      {bn(data.papers)}টি প্রশ্নপত্রের {bn(data.questions)}টি প্রশ্নের হিসাবে
                    </span>
                    <div className="relative mt-4">
                      <SectionBar light sections={data.sections} />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Chip on={importantOnly} onClick={() => setImportantOnly(!importantOnly)}>
                      {importantOnly ? "✓ " : ""}শুধু খুব গুরুত্বপূর্ণ
                    </Chip>
                    {(["high", "medium", "low"] as const).map((l) => (
                      <LevelPill key={l} level={l} />
                    ))}
                  </div>
                  <p className="text-[13px] leading-relaxed text-muted">
                    গুরুত্ব: যত শতাংশ প্রশ্নপত্রে টপিকটি এসেছে (২০%+ খুব গুরুত্বপূর্ণ, ৮%+ গুরুত্বপূর্ণ)। টপিক খুলে সেখান থেকেই পড়ুন বা টেস্ট দিন।
                  </p>
                </>
              )}

              <h2 className="mt-2 text-lg font-bold">{official ? "বিষয় ও টপিক" : "বিষয়ভিত্তিক বিশ্লেষণ"}</h2>
              {subjects.map((s) => (
                <Subject key={s.id} s={s} ranked={ranked} importantOnly={importantOnly} open={open} toggle={toggle} />
              ))}
              {subjects.length === 0 && <Empty title="কিছু পাওয়া যায়নি" sub={importantOnly ? "“শুধু খুব গুরুত্বপূর্ণ” বন্ধ করে দেখুন।" : undefined} />}
            </>
          )}
        </div>
      </PageBody>
    </SyllabusKind.Provider>
  );
}

/** অফিসিয়াল সিলেবাস ও নম্বর বণ্টন: each part with its marks, what it covers, and where to study it. */
function Official({ o, name, ranked }: { o: OfficialSyllabus; name: string | null; ranked: boolean }) {
  return (
    <section className="flex flex-col gap-3">
      <div className="rounded-2xl bg-[#0F5132] p-6 text-white">
        <div className="flex items-center gap-2">
          <Icon name="shield" size={20} />
          <div className="flex min-w-0 flex-1 flex-col">
            <strong className="text-lg">অফিসিয়াল সিলেবাস ও নম্বর বণ্টন</strong>
            {name && <span className="text-sm text-white/80">{name}</span>}
          </div>
          <strong className="font-display text-xl">মোট {bn(o.total)}</strong>
        </div>
        <div className="mt-4">
          <SectionBar light byIndex sections={o.parts.map((p) => ({ label: p.title, percent: p.percent }))} />
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {o.parts.map((p, i) => (
          <div key={`${p.title}-${i}`} className="flex flex-col gap-2.5 rounded-xl border border-line bg-surface p-4">
            <div className="flex items-start gap-2.5">
              <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: PART_COLORS[i % PART_COLORS.length] }} />
              <strong className="min-w-0 flex-1 text-[15px] leading-snug">{p.title}</strong>
              <span
                className="shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold"
                style={{ color: PART_COLORS[i % PART_COLORS.length], background: `${PART_COLORS[i % PART_COLORS.length]}1A` }}
              >
                {bn(p.marks)} নম্বর
              </span>
            </div>
            {p.items.length > 0 && (
              <ul className="ml-5 flex list-disc flex-col gap-1 text-[13px] leading-relaxed text-muted">
                {p.items.map((it, k) => (
                  <li key={k}>{it}</li>
                ))}
              </ul>
            )}
            {p.subject_id && (
              <div className="ml-5">
                <StudyLinks ids={{ subject_id: p.subject_id }} title={p.title} written={!ranked} />
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

function Subject({
  s,
  ranked,
  importantOnly,
  open,
  toggle,
}: {
  s: SyllabusSubject;
  ranked: boolean;
  importantOnly: boolean;
  open: Set<string>;
  toggle: (k: string) => void;
}) {
  const key = `s${s.id}`;
  const isOpen = open.has(key);
  const topics = s.topics.filter((t) => !importantOnly || t.level === "high");
  return (
    <div className={`overflow-hidden rounded-xl border bg-surface transition ${isOpen ? "border-navy/40 shadow-card" : "border-line"}`}>
      <button type="button" aria-expanded={isOpen} onClick={() => toggle(key)} className="flex w-full items-center gap-3 p-4 text-left">
        {ranked ? (
          <PercentRing value={s.percent} />
        ) : (
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-navy-soft text-navy">
            <Icon name="book" size={22} />
          </span>
        )}
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <strong className="text-[16px]">{s.name}</strong>
          <span className="text-[13px] text-muted">
            {!ranked
              ? `${bn(topics.length)}টি টপিক`
              : s.count === 0
                ? "এই পদের প্রশ্নপত্রে এখনো আসেনি"
                : `${bn(s.count)}টি প্রশ্ন, ${bn(s.papers)}টি প্রশ্নপত্রে, ${bn(topics.length)}টি টপিক`}
          </span>
        </span>
        {ranked && s.count > 0 && <LevelPill level={s.level} />}
        <Icon name="chevron" size={18} stroke={2.4} className={`shrink-0 text-muted transition ${isOpen ? "rotate-180" : ""}`} />
      </button>
      {isOpen && (
        <>
          <div className="px-4 pb-4">
            <StudyLinks ids={{ subject_id: s.id }} title={s.name} written={!ranked || s.written > 0} />
          </div>
          <div className="border-t border-line">
            {topics.map((t) => (
              <Topic key={t.id} s={s} t={t} ranked={ranked} open={open} toggle={toggle} />
            ))}
            {topics.length === 0 && <p className="px-4 py-3 text-sm text-muted">টপিক এখনো যোগ হয়নি।</p>}
          </div>
        </>
      )}
    </div>
  );
}

function Topic({ s, t, ranked, open, toggle }: { s: SyllabusSubject; t: SyllabusTopic; ranked: boolean; open: Set<string>; toggle: (k: string) => void }) {
  const kind = useContext(SyllabusKind);
  const readType = kind === "written" || kind === "viva" ? kind : "mcq";
  const key = `t${t.id}`;
  const isOpen = open.has(key);
  const color = ranked ? (LEVELS[t.level] ?? LEVELS.none)[1] : "var(--line)";
  return (
    <div className="border-b border-line last:border-b-0">
      <button type="button" aria-expanded={isOpen} onClick={() => toggle(key)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-bg">
        <span className="h-9 w-1 shrink-0 rounded-full" style={{ background: color }} />
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <strong className="text-[14.5px] font-semibold">{t.name}</strong>
          <span className="flex flex-wrap items-center gap-2">
            {ranked && <LevelPill level={t.level} />}
            {t.count > 0 && (
              <span className="text-xs text-muted">
                {bn(t.papers)}টি প্রশ্নপত্রে ({bn(t.paper_percent)}%), {bn(t.count)}টি প্রশ্ন
              </span>
            )}
          </span>
        </span>
        <Icon name="chevron" size={16} stroke={2.4} className={`shrink-0 text-muted transition ${isOpen ? "rotate-180" : ""}`} />
      </button>
      {isOpen && (
        <div className="flex flex-col gap-3 bg-bg px-4 pb-4 pl-8 pt-3">
          <StudyLinks ids={{ subject_id: s.id, topic_id: t.id }} title={t.name} written={!ranked || t.written > 0} />
          {t.sub_topics.length > 0 && (
            <div className="flex flex-col">
              <span className="mb-1 text-xs font-bold text-muted">সাবটপিক</span>
              {t.sub_topics.map((st) => {
                const [label, c] = LEVELS[st.level] ?? LEVELS.none;
                const q = `subject_id=${s.id}&topic_id=${t.id}&sub_topic_id=${st.id}`;
                return (
                  <div key={st.id} className="flex items-center gap-2.5 border-t border-line py-2 first:border-t-0">
                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: ranked ? c : "var(--muted)" }} />
                    <Link href={`/questions?${q}&type=${readType}`} className="flex min-w-0 flex-1 flex-col text-ink hover:text-navy">
                      <span className="text-[14px]">{st.name}</span>
                      {ranked && (
                        <span className="text-[11.5px] text-muted">
                          {st.count > 0 ? `${label}, ${bn(st.papers)}টি প্রশ্নপত্রে, ${bn(st.count)}টি প্রশ্ন` : label}
                        </span>
                      )}
                    </Link>
                    {readType === "mcq" && (
                      <Link
                        href={`/practice?${q}&count=20&start=1&title=${encodeURIComponent(`টেস্ট, ${st.name}`)}`}
                        title="টেস্ট দিন"
                        aria-label={`${st.name}: টেস্ট দিন`}
                        className="flex h-9 w-9 items-center justify-center rounded-full text-navy hover:bg-surface"
                      >
                        <Icon name="clock" size={17} />
                      </Link>
                    )}
                    <Icon name="chevRight" size={16} className="text-muted" />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
