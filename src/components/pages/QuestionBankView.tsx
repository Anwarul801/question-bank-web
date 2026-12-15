"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { QuestionCard } from "@/components/question/QuestionCard";
import { useActiveTrack } from "@/components/track/TrackProvider";
import { Icon } from "@/components/ui/Icon";
import { btn, Chip, Empty, ErrorBox, ExamSelect, FilterAside, FilterBlock, PageBody, PageHead, Skeleton } from "@/components/ui/kit";
import { bn } from "@/lib/bn";
import { api, apiPage } from "@/lib/client";
import type { Question, SubjectDetail, TrackDetail } from "@/lib/types";

const TYPES = ["mcq", "written", "viva"] as const;
const DIFFS: [string, string][] = [
  ["", "সব"],
  ["easy", "সহজ"],
  ["medium", "মাঝারি"],
  ["hard", "কঠিন"],
];

export function QuestionBankView() {
  const track = useActiveTrack();
  const [tab, setTab] = useState(0);
  const [subjects, setSubjects] = useState<TrackDetail["subjects"]>([]);
  const [subject, setSubject] = useState<number | null>(null);
  const [topics, setTopics] = useState<SubjectDetail["topics"]>([]);
  const [topic, setTopic] = useState<number | null>(null);
  const [diff, setDiff] = useState("");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState(""); // submitted search
  const [mode, setMode] = useState<"read" | "practice">("read");
  const [list, setList] = useState<Question[]>([]);
  const [page, setPage] = useState(1);
  const [last, setLast] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [score, setScore] = useState({ done: 0, right: 0 });
  const [dl, setDl] = useState(false);
  const type = TYPES[tab];

  // Subjects of the track (reset filters when the track changes).
  useEffect(() => {
    if (!track.id) return;
    setSubject(null);
    setTopic(null);
    api<TrackDetail>(`tracks/${track.id}`)
      .then((t) => setSubjects(t.subjects))
      .catch(() => setSubjects([]));
  }, [track.id]);

  useEffect(() => {
    setTopic(null);
    if (!subject) return setTopics([]);
    api<SubjectDetail>(`subjects/${subject}`, { query: { track_id: track.id } })
      .then((s) => setTopics(s.topics.filter((t) => t.questions > 0)))
      .catch(() => setTopics([]));
  }, [subject, track.id]);

  const load = useCallback(
    async (p: number) => {
      setLoading(true);
      setError(null);
      try {
        const res = await apiPage<Question>("questions", {
          query: { track_id: track.id, subject_id: subject, topic_id: topic, type, search: query, page: p, per_page: 20 },
        });
        setList((cur) => (p === 1 ? res.data : [...cur, ...res.data]));
        if (p === 1) setScore({ done: 0, right: 0 });
        setPage(p);
        setLast(res.meta?.last_page ?? 1);
        setTotal(res.meta?.total ?? res.data.length);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    },
    [track.id, subject, topic, type, query],
  );

  useEffect(() => {
    load(1);
  }, [load]);

  const shown = diff ? list.filter((q) => q.difficulty === diff) : list;
  const subjName = subjects.find((s) => s.id === subject)?.name;
  const topicName = topics.find((t) => t.id === topic)?.name;
  const anyFilter = !!(subject || topic || diff || query);
  const clearAll = () => {
    setSubject(null);
    setTopic(null);
    setDiff("");
    setSearch("");
    setQuery("");
  };

  return (
    <>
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
              <div className="flex max-h-[420px] flex-col gap-1 overflow-auto">
                {subjects.map((s) => {
                  const on = s.id === subject;
                  const n = s[type];
                  return (
                    <button
                      key={s.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setSubject(on ? null : s.id)}
                      className={`flex min-h-11 items-center gap-2 rounded-xl px-3 py-2 text-left text-[15px] ${on ? "bg-navy-soft font-semibold text-navy" : "hover:bg-bg"}`}
                    >
                      <span className="min-w-0 flex-1">{s.name_bn || s.name}</span>
                      <span className="text-xs text-muted">{bn(n)}</span>
                    </button>
                  );
                })}
                {!subjects.length && <span className="text-sm text-muted">বিষয় লোড হচ্ছে…</span>}
              </div>
            </FilterBlock>
            {topics.length > 0 && (
              <FilterBlock title="টপিক">
                <div className="flex flex-wrap gap-1.5">
                  {topics.map((t) => (
                    <Chip key={t.id} on={t.id === topic} onClick={() => setTopic(t.id === topic ? null : t.id)}>
                      {t.name}
                    </Chip>
                  ))}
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
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-surface p-3">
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
          {type === "mcq" && (
            <div role="group" aria-label="মোড" className="flex gap-1 rounded-xl bg-bg p-1">
              {(["read", "practice"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={mode === m}
                  onClick={() => setMode(m)}
                  className={`h-[38px] rounded-[9px] px-3.5 text-sm font-semibold ${mode === m ? "bg-surface text-navy shadow-card" : "text-muted"}`}
                >
                  {m === "read" ? "পড়ার মোড" : "প্র্যাকটিস মোড"}
                </button>
              ))}
            </div>
          )}
        </div>

        {dl && (
          <p role="status" className="rounded-xl bg-ok-soft px-3.5 py-3 text-sm leading-relaxed">
            এই ফিল্টারের প্রশ্নগুলো উত্তর আর ব্যাখ্যাসহ PDF হয়ে ডাউনলোড হবে, ইন্টারনেট ছাড়াও পড়তে পারবেন। এটি প্রিমিয়াম ফিচার।{" "}
            <Link href="/pricing" className="font-bold text-navy underline">
              প্রিমিয়াম দেখুন
            </Link>
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
          <span>
            দেখাচ্ছে: {[track.name, subjName || "সব বিষয়", topicName].filter(Boolean).join(" › ")} · {bn(total)}টি প্রশ্ন
            {type === "mcq" && (mode === "read" ? " · সঠিক উত্তর সবুজ করে দেখানো আছে" : " · অপশনে চাপ দিয়ে উত্তর দিন")}
          </span>
          {mode === "practice" && type === "mcq" && (
            <strong className="text-ink">
              উত্তর দিয়েছেন {bn(score.done)}টি · সঠিক {bn(score.right)}টি
            </strong>
          )}
        </div>

        {error && <ErrorBox text={error} onRetry={() => load(page)} />}

        {shown.map((q, i) => (
          <QuestionCard
            key={`${mode}-${q.id}`}
            q={q}
            no={i + 1}
            mode={type === "mcq" ? mode : "read"}
            onAnswer={(right) => setScore((s) => ({ done: s.done + 1, right: s.right + (right ? 1 : 0) }))}
          />
        ))}

        {loading && <Skeleton rows={page === 1 ? 3 : 1} />}

        {!loading && !error && shown.length === 0 && (
          <Empty
            title="এই ফিল্টারে এখনো কোনো প্রশ্ন নেই"
            sub="টপিক বা কঠিনতা বদলে দেখুন, বা সব ফিল্টার মুছে দিন।"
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

        <div className="mt-2 flex flex-wrap items-center justify-between gap-4 rounded-[20px] bg-deep p-6 text-white">
          <div className="flex flex-col gap-1">
            <strong className="text-lg">পড়া শেষ? এবার সময় ধরে নিজেকে যাচাই করুন</strong>
            <span className="text-sm text-[#C9D8EA]">{track.name} এর আসল পরীক্ষার মতো মডেল টেস্ট, নেগেটিভ মার্কিংসহ।</span>
          </div>
          <Link href="/exams" className="inline-flex h-11 items-center rounded-xl bg-white px-4.5 font-bold text-deep hover:text-deep">
            মডেল টেস্ট দিন
          </Link>
        </div>
      </PageBody>
    </>
  );
}
