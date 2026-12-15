"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { btn, Empty, ErrorBox, Html, Skeleton } from "@/components/ui/kit";
import { Icon } from "@/components/ui/Icon";
import { bn } from "@/lib/bn";
import { apiPage } from "@/lib/client";
import type { Question } from "@/lib/types";
import { Bar } from "./shared";

/** Leitner boxes (0 = new / again … 4 = known well), kept in this browser. */
const BOXES_KEY = "abc.flashcard_boxes_v1";

type Card = Question & { key_points?: string[] };

function readBoxes(): Record<number, number> {
  try {
    const m = JSON.parse(localStorage.getItem(BOXES_KEY) ?? "{}") as Record<string, number>;
    const out: Record<number, number> = {};
    for (const [k, v] of Object.entries(m)) if (Number.isFinite(Number(k)) && typeof v === "number") out[Number(k)] = v;
    return out;
  } catch {
    return {};
  }
}

function writeBoxes(b: Record<number, number>) {
  try {
    localStorage.setItem(BOXES_KEY, JSON.stringify(b));
  } catch {
    /* ignore */
  }
}

/** Key points if the question has them, otherwise the start of the answer. */
function points(q: Card): string[] {
  const kp = (q.key_points ?? []).map((p) => String(p).trim()).filter(Boolean);
  if (kp.length) return kp;
  const plain = (q.answer ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!plain) return [];
  return [plain.length > 400 ? `${plain.slice(0, 400)}…` : plain];
}

function shuffle<T>(a: T[]) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

type Deck = { queue: Card[]; total: number; known: number };

export function FlashcardDeckView({ subjectId, name }: { subjectId: number; name: string }) {
  const [deck, setDeck] = useState<Deck | null>(null);
  const [boxes, setBoxes] = useState<Record<number, number>>({});
  const [back, setBack] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [run, setRun] = useState(0);

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const b = readBoxes();
        const cards: Card[] = [];
        for (const type of ["written", "viva"]) {
          for (let page = 1; page <= 3 && cards.length < 60; page++) {
            const r = await apiPage<Card>("questions", { query: { subject_id: subjectId, type, per_page: 30, page } });
            cards.push(...r.data.filter((q) => points(q).length > 0));
            if (!r.meta || r.meta.current_page >= r.meta.last_page) break;
          }
        }
        // Weakest box first, shuffled inside a box.
        const picked = shuffle(cards)
          .sort((x, y) => (b[x.id] ?? 0) - (b[y.id] ?? 0))
          .slice(0, 30);
        if (!live) return;
        setBoxes(b);
        setDeck({ queue: picked, total: picked.length, known: 0 });
        setBack(false);
      } catch (e) {
        if (live) setError((e as Error).message);
      }
    })();
    return () => {
      live = false;
    };
  }, [subjectId, run]);

  const reload = () => {
    setDeck(null);
    setError(null);
    setRun((r) => r + 1);
  };

  const answer = (know: boolean) => {
    if (!deck || !deck.queue.length) return;
    const [q, ...rest] = deck.queue;
    const nb = { ...boxes, [q.id]: know ? Math.min((boxes[q.id] ?? 0) + 1, 4) : 0 };
    if (!know) rest.splice(Math.min(3, rest.length), 0, q); // comes back soon
    setBoxes(nb);
    writeBoxes(nb);
    setDeck({ ...deck, queue: rest, known: deck.known + (know ? 1 : 0) });
    setBack(false);
  };

  // Keyboard: space flips, → know, ← again.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!deck?.queue.length || (e.target as HTMLElement)?.closest("input,textarea")) return;
      if (e.key === " ") {
        e.preventDefault();
        setBack((b) => !b);
      } else if (e.key === "ArrowRight") answer(true);
      else if (e.key === "ArrowLeft") answer(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  let body: React.ReactNode;
  if (error) body = <ErrorBox text={error} onRetry={reload} />;
  else if (!deck) body = <Skeleton rows={2} />;
  else if (deck.total === 0)
    body = (
      <Empty
        title="এই বিষয়ে এখনও মূল পয়েন্টসহ উত্তর নেই।"
        sub="অন্য একটি বিষয় বেছে নিন।"
        action={
          <Link href="/tools/flashcards" className={btn.navy}>
            বিষয় তালিকা
          </Link>
        }
      />
    );
  else if (deck.queue.length === 0)
    body = (
      <div className="flex flex-col items-center gap-3 rounded-[24px] border border-line bg-surface px-6 py-14 text-center">
        <span className="flex h-20 w-20 items-center justify-center rounded-full bg-amber-soft text-amber">
          <Icon name="trophy" size={40} />
        </span>
        <strong className="text-2xl">সব কার্ড শেষ!</strong>
        <span className="text-muted">{bn(deck.total)}টি কার্ড আজ রিভিশন হলো।</span>
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          <button type="button" onClick={reload} className={btn.primary}>
            <Icon name="redo" size={17} /> আবার শুরু
          </button>
          <Link href="/tools/flashcards" className={btn.ghost}>
            অন্য বিষয়
          </Link>
        </div>
      </div>
    );
  else {
    const card = deck.queue[0];
    const box = boxes[card.id] ?? 0;
    const pts = points(card);
    const dots = (light: boolean) => (
      <span className="flex gap-1" aria-label={`বাক্স ${bn(box)}/৪`}>
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={`h-2 w-2 rounded-full ${i < box ? "bg-[#F5B83D]" : light ? "bg-white/25" : "bg-line"}`} />
        ))}
      </span>
    );
    body = (
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <Bar value={deck.known / deck.total} className="h-2.5" />
          <span className="shrink-0 text-sm font-bold tabular-nums">
            {bn(deck.known)}/{bn(deck.total)}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setBack(!back)}
          aria-label={back ? "আবার প্রশ্ন দেখুন" : "উত্তর দেখুন"}
          className="group block w-full text-left [perspective:1600px]"
        >
          <div
            className={`relative grid min-h-[360px] transition-transform duration-500 [transform-style:preserve-3d] ${back ? "[transform:rotateY(180deg)]" : ""}`}
          >
            {/* front */}
            <div className="col-start-1 row-start-1 flex flex-col gap-4 rounded-[26px] bg-linear-to-br from-[#124E84] to-deep p-6 text-white shadow-xl [backface-visibility:hidden] md:p-8">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-white/15 px-3 py-1 text-[13px] font-bold">প্রশ্ন</span>
                {dots(true)}
              </div>
              <div className="flex flex-1 items-center text-[20px] font-semibold leading-relaxed md:text-[22px]">
                <Html html={card.text} />
              </div>
              <span className="text-center text-[13px] text-white/65">উত্তর দেখতে কার্ডে চাপুন · Space</span>
            </div>
            {/* back */}
            <div className="col-start-1 row-start-1 flex flex-col gap-4 overflow-auto rounded-[26px] border border-line bg-surface p-6 shadow-xl [backface-visibility:hidden] [transform:rotateY(180deg)] md:p-8">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-ok-soft px-3 py-1 text-[13px] font-bold text-ok">মূল পয়েন্ট</span>
                {dots(false)}
              </div>
              <ul className="flex flex-1 flex-col gap-2.5">
                {pts.map((p, i) => (
                  <li key={i} className="flex gap-3 text-[16px] leading-relaxed">
                    <span className="mt-[11px] h-2 w-2 shrink-0 rounded-full bg-ok" />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
              <span className="text-center text-[13px] text-muted">আবার প্রশ্ন দেখতে চাপুন</span>
            </div>
          </div>
        </button>

        <div className="grid grid-cols-2 gap-3">
          <button type="button" onClick={() => answer(false)} className="inline-flex h-13 items-center justify-center gap-2 rounded-2xl border-2 border-brand/40 bg-surface font-bold text-brand hover:bg-brand-soft">
            <Icon name="redo" size={18} /> আবার দেখব
          </button>
          <button type="button" onClick={() => answer(true)} className="inline-flex h-13 items-center justify-center gap-2 rounded-2xl bg-ok font-bold text-white hover:opacity-90">
            <Icon name="check" size={18} stroke={2.6} /> জানি
          </button>
        </div>
        <p className="text-center text-[12.5px] text-muted">কিবোর্ডে: Space উল্টায় · → জানি · ← আবার দেখব</p>
      </div>
    );
  }

  return (
    <div className="container-x max-w-[760px] pb-18 pt-7">
      <div className="mb-5 flex items-center gap-3">
        <Link href="/tools/flashcards" aria-label="বিষয় তালিকা" className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface text-ink hover:border-navy">
          <Icon name="chevLeft" size={20} />
        </Link>
        <div className="flex min-w-0 flex-col">
          <span className="text-[13px] text-muted">ফ্ল্যাশকার্ড</span>
          <h1 className="truncate text-2xl font-bold md:text-[28px]">{name}</h1>
        </div>
      </div>
      {body}
    </div>
  );
}
