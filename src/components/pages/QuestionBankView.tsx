"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { QuestionCard } from "@/components/question/QuestionCard";
import { ListenBar, useListen } from "@/components/study/Listen";
import { useProgress } from "@/components/study/ProgressProvider";
import { placeKey, readLast, readSpot, saveSpot, type LastStudy, type ListPlace } from "@/components/study/spot";
import { useActiveTrack } from "@/components/track/TrackProvider";
import { Icon } from "@/components/ui/Icon";
import { AppPromo } from "@/components/ui/AppPromo";
import { btn, Chip, Empty, ErrorBox, ExamSelect, FilterAside, FilterBlock, PageBody, PageHead, Skeleton } from "@/components/ui/kit";
import { bn } from "@/lib/bn";
import { UrlSync } from "@/lib/url-sync";
import { api, apiPage } from "@/lib/client";
import { dueReviews, mistakes, seenOf, type Progress } from "@/lib/progress";
import type { Question, SubjectDetail, TrackDetail } from "@/lib/types";

const TYPES = ["mcq", "written", "viva"] as const;
const DIFFS: [string, string][] = [
  ["", "সব"],
  ["easy", "সহজ"],
  ["medium", "মাঝারি"],
  ["hard", "কঠিন"],
];
type Show = "all" | "unread" | "mistakes" | "bookmarks";
const SHOWS: [Show, string][] = [
  ["all", "সব"],
  ["unread", "পড়া হয়নি"],
  ["mistakes", "ভুল"],
  ["bookmarks", "বুকমার্ক"],
];

const pct = (seen: number, total: number) => (total > 0 ? Math.min(100, Math.round((seen / total) * 100)) : 0);

/** Every question the learner has answered, marked read or heard. */
function seenSet(p: Progress) {
  const s = new Set<number>(Object.keys(p.answers).map(Number));
  for (const id of p.done) s.add(id);
  for (const ids of Object.values(p.topics)) for (const id of ids) s.add(id);
  return s;
}

function Bar({ value, tone = "bg-ok" }: { value: number; tone?: string }) {
  return (
    <span className="block h-1.5 w-full overflow-hidden rounded-full bg-bg" aria-hidden="true">
      <span className={`block h-full rounded-full ${tone} transition-[width] duration-500`} style={{ width: `${value}%` }} />
    </span>
  );
}

/** Index of the first card still showing below the sticky header. */
function topCard(): number | null {
  const cards = document.querySelectorAll<HTMLElement>("[data-qi]");
  for (const el of cards) {
    const r = el.getBoundingClientRect();
    if (r.bottom > 140) return Number(el.dataset.qi);
  }
  return null;
}

const scrollToCard = (i: number) => document.getElementById(`qc-${i}`)?.scrollIntoView({ behavior: "smooth", block: "start" });

export function QuestionBankView() {
  const track = useActiveTrack();
  const { progress, markSeen } = useProgress();
  const [tab, setTab] = useState(0);
  const [subjects, setSubjects] = useState<TrackDetail["subjects"]>([]);
  const [subject, setSubject] = useState<number | null>(null);
  const [topics, setTopics] = useState<SubjectDetail["topics"]>([]);
  const [topic, setTopic] = useState<number | null>(null);
  const [subTopic, setSubTopic] = useState<number | null>(null); // only from a link (?sub_topic_id, e.g. the syllabus page)
  const [diff, setDiff] = useState("");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState(""); // submitted search
  const [show, setShow] = useState<Show>("all");
  const [mode, setMode] = useState<"read" | "practice">("read");
  // Written only: real written answers (লিখিত) or answered in a word or a line (এক কথায়), listed apart.
  const [form, setForm] = useState<"long" | "short">("long");
  const [list, setList] = useState<Question[]>([]);
  const [page, setPage] = useState(1);
  const [last, setLast] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [score, setScore] = useState({ done: 0, right: 0 });
  const [dl, setDl] = useState(false);
  const [seenSnap, setSeenSnap] = useState<Set<number>>(() => new Set());
  const [hint, setHint] = useState(0); // "আগের বার প্রশ্ন N-এ থেমেছিলেন"
  const [jump, setJump] = useState<number | null>(null);
  const [lastStudy, setLastStudy] = useState<LastStudy | null>(null);
  const type = TYPES[tab];
  const listForm = type === "written" ? form : undefined;

  const progRef = useRef(progress);
  useLayoutEffect(() => {
    progRef.current = progress;
  });
  const autoJump = useRef<number | null>(null);
  const req = useRef(0);
  const subjectRef = useRef(subject);
  useEffect(() => {
    subjectRef.current = subject;
  }, [subject]);
  const resumed = useRef(false);

  const place: ListPlace = { track: track.id, subject, topic, type, form: listForm };
  const resumable = show === "all" && !query && !diff && !subTopic;
  const subjName = subjects.find((s) => s.id === subject);
  const topicRow = topics.find((t) => t.id === topic);
  const label = [track.name, subjName ? subjName.name_bn || subjName.name : "সব বিষয়", topicRow?.name, type === "mcq" ? "MCQ" : type === "written" ? "লিখিত" : "ভাইভা"]
    .filter(Boolean)
    .join(" › ");

  // Subjects of the track. Another track picked: a subject it does not have is cleared.
  // Waits for the saved track (not the IT Jobs fallback), else a subject from the link could be dropped as "not in this track".
  useEffect(() => {
    if (!track.id || !track.ready) return;
    let live = true;
    api<TrackDetail>(`tracks/${track.id}`)
      .then((t) => {
        if (!live) return;
        setSubjects(t.subjects);
        if (subjectRef.current && !t.subjects.some((x) => x.id === subjectRef.current)) {
          setSubject(null);
          setTopic(null);
          setSubTopic(null);
        }
      })
      .catch(() => live && setSubjects([]));
    return () => {
      live = false;
    };
  }, [track.id, track.ready]);

  // Opened from a link: /questions?subject_id=3&topic_id=12&sub_topic_id=5&type=written
  const fromUrl = useCallback((sp: URLSearchParams, reset: boolean) => {
    const n = (k: string) => (/^\d+$/.test(sp.get(k) ?? "") ? Number(sp.get(k)) : null);
    const t = TYPES.indexOf((sp.get("type") ?? "") as (typeof TYPES)[number]);
    if (reset || t > 0) setTab(Math.max(0, t));
    if (reset || n("subject_id")) {
      setSubject(n("subject_id"));
      setTopic(n("topic_id"));
      setSubTopic(n("sub_topic_id"));
    }
    const q = sp.get("search") ?? "";
    if (reset || q) {
      setSearch(q);
      setQuery(q);
    }
  }, []);
  useEffect(() => fromUrl(new URLSearchParams(location.search), false), [fromUrl]);

  useEffect(() => {
    if (!subject) return setTopics([]);
    let live = true;
    api<SubjectDetail>(`subjects/${subject}`, { query: { track_id: track.id } })
      .then((s) => live && setTopics(s.topics.filter((t) => t.questions > 0)))
      .catch(() => live && setTopics([]));
    return () => {
      live = false;
    };
  }, [subject, track.id]);

  const pickSubject = (id: number | null) => {
    setSubject(id);
    setTopic(null);
    setSubTopic(null);
  };
  const pickTopic = (id: number | null) => {
    setTopic(id);
    setSubTopic(null);
  };

  const load = useCallback(
    async (p: number) => {
      const prog = progRef.current;
      const me = ++req.current; // a newer request makes this one's answer stale
      const only = show === "mistakes" ? mistakes(prog) : show === "bookmarks" ? [...prog.bookmarks].reverse() : null;
      setLoading(true);
      setError(null);
      if (p === 1) {
        setHint(0);
        setSeenSnap(show === "unread" ? seenSet(prog) : new Set());
      }
      if (only && !only.length) {
        setList([]);
        setTotal(0);
        setPage(1);
        setLast(1);
        setLoading(false);
        return;
      }
      try {
        const res = await apiPage<Question>("questions", {
          query: {
            track_id: track.id,
            subject_id: subject,
            topic_id: topic,
            sub_topic_id: subTopic,
            type,
            form: only ? null : listForm,
            search: query,
            ids: only ? only.slice(0, 300).join(",") : null,
            page: p,
            per_page: 20,
          },
        });
        if (me !== req.current) return;
        setList((cur) => (p === 1 ? res.data : [...cur, ...res.data]));
        if (p === 1) {
          setScore({ done: 0, right: 0 });
          const want = autoJump.current;
          autoJump.current = null;
          const spot = show === "all" && !query && !subTopic ? readSpot({ track: track.id, subject, topic, type, form: listForm }) : 0;
          if (want !== null && want > 0) setJump(want);
          else if (spot > 0) setHint(spot);
        }
        setPage(p);
        setLast(res.meta?.last_page ?? 1);
        setTotal(res.meta?.total ?? res.data.length);
      } catch (e) {
        if (me === req.current) setError((e as Error).message);
      } finally {
        if (me === req.current) setLoading(false);
      }
    },
    [track.id, subject, topic, subTopic, type, listForm, query, show],
  );

  useEffect(() => {
    load(1);
  }, [load]);

  const shown = list.filter((q) => (!diff || q.difficulty === diff) && (show !== "unread" || !seenSnap.has(q.id)));

  // শুনে পড়ুন: this same list, read aloud.
  const listen = useListen({
    items: shown,
    more: page < last,
    loading,
    loadMore: () => load(page + 1),
    readOptions: true,
    onIndex: (i) => {
      scrollToCard(i);
      if (resumable) saveSpot(place, i, label);
    },
    onHeard: (q) => markSeen(q),
    onEnd: () => resumable && saveSpot(place, 0, label),
  });

  // A new list: stop reading aloud.
  useEffect(() => {
    listen.close();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the list changes
  }, [track.id, subject, topic, subTopic, type, listForm, query, show]);

  // Jump to a saved spot once enough pages are in.
  useEffect(() => {
    if (jump === null || loading) return;
    if (shown.length > jump) {
      setJump(null);
      setHint(0);
      requestAnimationFrame(() => scrollToCard(jump));
    } else if (page < last && !error) load(page + 1);
    else setJump(null);
  }, [jump, loading, shown.length, page, last, error, load]);

  // Reading by scrolling: remember the card at the top (listening saves its own place).
  const placeRef = useRef({ place, label, resumable, plain: show === "all" && !query && !subTopic, listening: listen.playing, pending: hint > 0 || jump !== null });
  useLayoutEffect(() => {
    placeRef.current = { place, label, resumable, plain: show === "all" && !query && !subTopic, listening: listen.playing, pending: hint > 0 || jump !== null };
  });
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | null = null;
    const onScroll = () => {
      if (t) clearTimeout(t);
      t = setTimeout(() => {
        const r = placeRef.current;
        if (!r.resumable || r.listening || r.pending) return; // a saved spot not taken up yet stays
        const i = topCard();
        if (i !== null && (i > 0 || window.scrollY < 200)) saveSpot(r.place, i, r.label);
      }, 500);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (t) clearTimeout(t);
    };
  }, []);

  // "যেখানে থেমেছিলেন" from the last visit (another list), or straight back with ?resume=1.
  useEffect(() => {
    setLastStudy(readLast());
  }, []);
  const applyLast = useCallback(
    (l: LastStudy) => {
      const now = placeRef.current;
      if (placeKey(l) === placeKey(now.place) && now.plain) {
        // The same list is open: no reload will come, so go there now.
        setJump(l.index);
        setLastStudy(null);
        return;
      }
      autoJump.current = l.index;
      setTab(Math.max(0, TYPES.indexOf(l.type)));
      setForm(l.form === "short" ? "short" : "long");
      setSubject(l.subject);
      setTopic(l.topic);
      setSubTopic(null);
      setDiff("");
      setSearch("");
      setQuery("");
      setShow("all");
      setLastStudy(null);
    },
    [],
  );
  useEffect(() => {
    if (resumed.current || !lastStudy || !track.id || !track.ready || lastStudy.track !== track.id) return;
    if (new URLSearchParams(location.search).get("resume") !== "1") return;
    resumed.current = true;
    applyLast(lastStudy);
  }, [lastStudy, track.id, track.ready, applyLast]);

  const offerLast = !!lastStudy && lastStudy.track === track.id && placeKey(lastStudy) !== placeKey(place) && (lastStudy.index > 0 || lastStudy.subject !== null);

  const anyFilter = !!(subject || topic || subTopic || diff || query || show !== "all");
  const subTopicName = subTopic ? topics.flatMap((t) => t.sub_topics).find((x) => x.id === subTopic)?.name : null;
  const clearAll = () => {
    pickSubject(null);
    setDiff("");
    setSearch("");
    setQuery("");
    setShow("all");
  };

  // Progress of what is chosen (subject / topic / whole track) for this question type.
  const scopeTotal = topicRow ? (topicRow[type] ?? topicRow.questions) : subjName ? subjName[type] : subjects.reduce((a, s) => a + s[type], 0);
  const scopeSeen = topicRow
    ? seenOf(progress, `topic:${topicRow.id}`, type)
    : subjName
      ? seenOf(progress, `subject:${subjName.id}`, type)
      : subjects.reduce((a, s) => a + Math.min(s[type], seenOf(progress, `subject:${s.id}`, type)), 0);
  const nMistakes = mistakes(progress).length;
  const nDue = dueReviews(progress).length;

  return (
    <>
      <UrlSync skipFirst onChange={(sp) => fromUrl(sp, true)} />
      <PageHead
        icon="book"
        title="প্রশ্ন ব্যাংক"
        sub={`${track.name} এর বিষয়ভিত্তিক MCQ, লিখিত আর ভাইভা প্রশ্ন, ব্যাখ্যাসহ।`}
        action={
          <Link href="/exams" className={btn.primary}>
            এই বিষয়গুলোতে মডেল টেস্ট দিন
            <Icon name="arrow" size={18} stroke={2.4} />
          </Link>
        }
        tabs={["MCQ", "লিখিত", "ভাইভা"]}
        tab={tab}
        onTab={setTab}
      />
      <PageBody
        aside={
          <FilterAside>
            <ExamSelect />
            <FilterBlock title="বিষয়">
              <div className="flex max-h-[460px] flex-col gap-1 overflow-auto">
                {subjects.map((s) => {
                  const on = s.id === subject;
                  const n = s[type];
                  const seen = Math.min(n, seenOf(progress, `subject:${s.id}`, type));
                  const p = pct(seen, n);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => pickSubject(on ? null : s.id)}
                      className={`flex min-h-11 flex-col gap-1.5 rounded-xl px-3 py-2 text-left text-[15px] ${on ? "bg-navy-soft font-semibold text-navy" : "hover:bg-bg"}`}
                    >
                      <span className="flex w-full items-center gap-2">
                        <span className="min-w-0 flex-1">{s.name_bn || s.name}</span>
                        <span className="text-xs text-muted">{seen > 0 ? `${bn(p)}%` : bn(n)}</span>
                      </span>
                      {seen > 0 && <Bar value={p} />}
                    </button>
                  );
                })}
                {!subjects.length && <span className="text-sm text-muted">বিষয় লোড হচ্ছে…</span>}
              </div>
            </FilterBlock>
            {topics.length > 0 && (
              <FilterBlock title="টপিক">
                <div className="flex max-h-[360px] flex-col gap-1 overflow-auto">
                  {topics.map((t) => {
                    const on = t.id === topic;
                    const n = t[type] ?? t.questions;
                    const seen = Math.min(n, seenOf(progress, `topic:${t.id}`, type));
                    const p = pct(seen, n);
                    return (
                      <button
                        key={t.id}
                        type="button"
                        aria-pressed={on}
                        onClick={() => pickTopic(on ? null : t.id)}
                        className={`flex flex-col gap-1.5 rounded-xl border px-3 py-2 text-left text-sm ${on ? "border-navy bg-navy-soft font-semibold text-navy" : "border-transparent hover:bg-bg"}`}
                      >
                        <span className="flex w-full items-center gap-2">
                          {seen >= n && n > 0 ? (
                            <span className="flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-ok text-white">
                              <Icon name="check" size={11} stroke={3.2} />
                            </span>
                          ) : null}
                          <span className="min-w-0 flex-1">{t.name}</span>
                          <span className="text-xs text-muted">{seen > 0 ? `${bn(seen)}/${bn(n)}` : bn(n)}</span>
                        </span>
                        {seen > 0 && <Bar value={p} />}
                      </button>
                    );
                  })}
                </div>
              </FilterBlock>
            )}
            {subTopic && (
              <FilterBlock title="সাব-টপিক">
                <div className="flex flex-wrap gap-1.5">
                  <Chip on onClick={() => setSubTopic(null)}>
                    {subTopicName ?? "বাছাই করা সাব-টপিক"} ✕
                  </Chip>
                </div>
              </FilterBlock>
            )}
            {type === "mcq" && (
              <FilterBlock title="কঠিনতা">
                <div className="flex flex-wrap gap-1.5">
                  {DIFFS.map(([v, t]) => (
                    <Chip key={v} on={v === diff} onClick={() => setDiff(v)}>
                      {t}
                    </Chip>
                  ))}
                </div>
              </FilterBlock>
            )}
            {anyFilter && (
              <button type="button" onClick={clearAll} className="h-11 rounded-xl border border-line font-semibold text-brand">
                সব ফিল্টার মুছুন
              </button>
            )}
          </FilterAside>
        }
      >
        {offerLast && lastStudy && (
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-navy/20 bg-navy-soft p-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-navy text-surface">
              <Icon name="redo" size={20} />
            </span>
            <div className="flex min-w-0 flex-1 flex-col">
              <strong className="text-[15px]">যেখানে থেমেছিলেন</strong>
              <span className="truncate text-sm text-muted">
                {lastStudy.label}, প্রশ্ন {bn(lastStudy.index + 1)}
              </span>
            </div>
            <button type="button" onClick={() => applyLast(lastStudy)} className={btn.navy}>
              চালিয়ে যান
            </button>
            <button type="button" aria-label="লুকান" onClick={() => setLastStudy(null)} className="flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-surface">
              <Icon name="close" size={16} />
            </button>
          </div>
        )}

        {/* My progress here */}
        <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4 md:flex-row md:items-center md:gap-5">
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <span className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
              <span className="font-semibold">
                আপনার অগ্রগতি <span className="font-normal text-muted">· {topicRow?.name || (subjName ? subjName.name_bn || subjName.name : "সব বিষয়")}</span>
              </span>
              <span className="text-muted">
                <strong className="text-ink">{bn(Math.min(scopeSeen, scopeTotal))}</strong>/{bn(scopeTotal)} পড়া, {bn(pct(scopeSeen, scopeTotal))}%
              </span>
            </span>
            <Bar value={pct(scopeSeen, scopeTotal)} />
          </div>
          <div className="flex shrink-0 gap-2">
            <Link href="/mistakes" className="flex h-10 items-center gap-1.5 rounded-xl bg-brand-soft px-3 text-sm font-semibold text-brand hover:text-brand">
              ভুল {bn(nMistakes)}
            </Link>
            <Link href="/bookmarks" className="flex h-10 items-center gap-1.5 rounded-xl bg-navy-soft px-3 text-sm font-semibold text-navy hover:text-navy">
              <Icon name="bookmark" size={14} />
              {bn(progress.bookmarks.length)}
            </Link>
            {nDue > 0 && (
              <Link href="/review" className="flex h-10 items-center gap-1.5 rounded-xl bg-amber-soft px-3 text-sm font-semibold text-amber hover:text-amber">
                রিভিউ {bn(nDue)}
              </Link>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-3">
          <div className="flex flex-wrap items-center gap-3">
            <form
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                setQuery(search.trim());
              }}
              className="flex h-[46px] min-w-0 flex-[1_1_260px] items-center gap-2 rounded-xl border border-line bg-bg px-3 text-muted"
            >
              <Icon name="search" size={18} />
              <label htmlFor="qsearch" className="sr-only">
                প্রশ্ন খুঁজুন
              </label>
              <input
                id="qsearch"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="প্রশ্ন বা অপশনের শব্দ লিখে Enter চাপুন"
                className="min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none"
              />
            </form>
            <button type="button" aria-pressed={dl} onClick={() => setDl(!dl)} className={btn.ghost}>
              <Icon name="download" size={16} />
              অফলাইনে পড়তে ডাউনলোড
            </button>
            {type === "written" && (
              <div role="group" aria-label="উত্তরের ধরন" className="flex gap-1 rounded-xl bg-bg p-1">
                {(["long", "short"] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    aria-pressed={form === f}
                    onClick={() => setForm(f)}
                    className={`h-[38px] rounded-lg px-3.5 text-sm font-semibold ${form === f ? "bg-surface text-navy shadow-card" : "text-muted"}`}
                  >
                    {f === "long" ? "লিখিত" : "এক কথায়"}
                  </button>
                ))}
              </div>
            )}
            {type === "mcq" && (
              <div role="group" aria-label="মোড" className="flex gap-1 rounded-xl bg-bg p-1">
                {(["read", "practice"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={mode === m}
                    onClick={() => setMode(m)}
                    className={`h-[38px] rounded-lg px-3.5 text-sm font-semibold ${mode === m ? "bg-surface text-navy shadow-card" : "text-muted"}`}
                  >
                    {m === "read" ? "পড়ার মোড" : "প্র্যাকটিস মোড"}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-3 border-t border-line pt-3">
            <div role="group" aria-label="কোন প্রশ্ন দেখাবে" className="flex flex-wrap gap-1 rounded-xl bg-bg p-1">
              {SHOWS.map(([v, t]) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={show === v}
                  onClick={() => setShow(v)}
                  className={`h-[38px] rounded-lg px-3.5 text-sm font-semibold ${show === v ? "bg-surface text-navy shadow-card" : "text-muted hover:text-ink"}`}
                >
                  {t}
                </button>
              ))}
            </div>
            <button
              type="button"
              aria-pressed={listen.active}
              onClick={() => (listen.active ? listen.close() : listen.start(topCard() ?? 0))}
              disabled={!shown.length && !listen.active}
              className={`ml-auto ${listen.active ? btn.navy : btn.outline}`}
            >
              <Icon name={listen.active ? "stop" : "audioFull"} size={17} />
              {listen.active ? "শোনা বন্ধ" : "শুনে পড়ুন"}
            </button>
          </div>
        </div>

        {dl && (
          <p role="status" className="rounded-xl bg-ok-soft px-3.5 py-3 text-sm leading-relaxed">
            এই ফিল্টারের প্রশ্নগুলো উত্তর আর ব্যাখ্যাসহ PDF হয়ে ডাউনলোড হবে, ইন্টারনেট ছাড়াও পড়তে পারবেন। এটি প্রিমিয়াম ফিচার।{" "}
            <Link href="/pricing" className="font-bold text-navy underline">
              প্রিমিয়াম দেখুন
            </Link>
          </p>
        )}

        <AppPromo />

        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
          <span>
            দেখাচ্ছে: {[track.name, subjName ? subjName.name_bn || subjName.name : "সব বিষয়", topicRow?.name, subTopicName].filter(Boolean).join(" › ")}, {bn(total)}টি প্রশ্ন
            {show === "unread" && list.length > 0 && `, লোড হওয়া ${bn(list.length)}টির মধ্যে ${bn(shown.length)}টি পড়া হয়নি`}
            {type === "mcq" && (mode === "read" ? ", সঠিক উত্তর সবুজ করে দেখানো আছে" : ", অপশনে চাপ দিয়ে উত্তর দিন")}
          </span>
          {mode === "practice" && type === "mcq" && (
            <strong className="text-ink">
              উত্তর দিয়েছেন {bn(score.done)}টি, সঠিক {bn(score.right)}টি
            </strong>
          )}
        </div>

        {hint > 0 && resumable && (
          <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-brand-soft px-4 py-3">
            <Icon name="redo" size={18} className="text-brand" />
            <span className="min-w-0 flex-1 text-sm font-semibold text-brand">আগের বার প্রশ্ন {bn(hint + 1)}-এ থেমেছিলেন।</span>
            <button
              type="button"
              onClick={() => {
                setJump(hint);
                setHint(0);
              }}
              className="h-9 rounded-lg bg-brand px-3.5 text-sm font-semibold text-white"
            >
              সেখানে যান
            </button>
            <button
              type="button"
              onClick={() => {
                saveSpot(place, 0, label);
                setHint(0);
              }}
              className="h-9 rounded-lg border border-brand/40 px-3.5 text-sm font-semibold text-brand"
            >
              শুরু থেকে
            </button>
          </div>
        )}

        {error && <ErrorBox text={error} onRetry={() => load(page)} />}

        {shown.map((q, i) => (
          <div key={`${mode}-${q.id}`} data-qi={i}>
            <QuestionCard
              q={q}
              no={i + 1}
              anchor={`qc-${i}`}
              reading={listen.active && listen.cur === i}
              mode={type === "mcq" ? mode : "read"}
              onAnswer={(right) => setScore((s) => ({ done: s.done + 1, right: s.right + (right ? 1 : 0) }))}
            />
          </div>
        ))}

        {loading && <Skeleton rows={page === 1 ? 3 : 1} />}

        {!loading && !error && shown.length === 0 && (
          <Empty
            title={
              show === "mistakes"
                ? "এখানে কোনো ভুল উত্তর নেই"
                : show === "bookmarks"
                  ? "এখানে কোনো বুকমার্ক নেই"
                  : show === "unread" && list.length > 0
                    ? "লোড হওয়া সব প্রশ্ন পড়া হয়ে গেছে"
                    : "এই ফিল্টারে এখনো কোনো প্রশ্ন নেই"
            }
            sub={
              show === "mistakes"
                ? "প্র্যাকটিস মোডে ভুল উত্তর দিলে প্রশ্নটি এখানে জমা হয়, পরে আবার চেষ্টা করতে পারবেন।"
                : show === "bookmarks"
                  ? "প্রশ্নের নিচে “সেভ করুন” চাপলে এখানে পাবেন।"
                  : show === "unread" && page < last
                    ? "নিচের বোতাম চেপে আরও প্রশ্ন আনুন।"
                    : "টপিক বা কঠিনতা বদলে দেখুন, বা সব ফিল্টার মুছে দিন।"
            }
            action={
              anyFilter && (
                <button type="button" onClick={clearAll} className={btn.ghost}>
                  সব ফিল্টার মুছুন
                </button>
              )
            }
          />
        )}

        {!loading && page < last && (
          <button type="button" onClick={() => load(page + 1)} className={`${btn.ghost} self-center`}>
            আরও প্রশ্ন দেখুন
          </button>
        )}

        <div className="mt-2 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-deep p-6 text-white">
          <div className="flex flex-col gap-1">
            <strong className="text-lg">পড়া শেষ? এবার সময় ধরে নিজেকে যাচাই করুন</strong>
            <span className="text-sm text-[#C9D8EA]">{track.name} এর আসল পরীক্ষার মতো মডেল টেস্ট, নেগেটিভ মার্কিংসহ।</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href={subject ? `/practice?subject_id=${subject}${topic ? `&topic_id=${topic}` : ""}` : "/practice"}
              className="inline-flex h-11 items-center rounded-xl border border-white/30 px-4.5 font-bold text-white hover:text-white"
            >
              দ্রুত প্র্যাকটিস
            </Link>
            <Link href="/exams" className="inline-flex h-11 items-center rounded-xl bg-white px-4.5 font-bold text-deep hover:text-deep">
              মডেল টেস্ট দিন
            </Link>
          </div>
        </div>

        {listen.active && <div className="h-28" aria-hidden="true" />}
      </PageBody>
      <ListenBar listen={listen} items={shown} title={label} />
    </>
  );
}
