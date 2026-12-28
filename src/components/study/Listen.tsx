"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { bn } from "@/lib/bn";
import type { Question } from "@/lib/types";
import { plainText, questionSpeech, Reader } from "./speech";

export const SPEEDS = [0.75, 1, 1.25, 1.5] as const;

type Opts = {
  /** The list as loaded so far. */
  items: Question[];
  /** More pages can be loaded after the last item. */
  more?: boolean;
  /** A page is loading now. */
  loading?: boolean;
  loadMore?: () => void;
  /** Read the options (MCQ). */
  readOptions?: boolean;
  /** Read the explanation too. */
  readExplain?: boolean;
  /** The question being read changed (scroll to it, remember the spot). */
  onIndex?: (i: number) => void;
  /** A question was heard to the end (counts as read). */
  onHeard?: (q: Question) => void;
  /** Everything was heard. */
  onEnd?: () => void;
};

export type Listen = ReturnType<typeof useListen>;

/**
 * শুনে পড়ুন for a question list: reads question after question (loading more pages as needed),
 * with play / pause, previous / next and speed. Like the app's study list player.
 */
export function useListen(opts: Opts) {
  const [active, setActive] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [cur, setCur] = useState(0);
  const [piece, setPiece] = useState(0);
  const [pieces, setPieces] = useState<string[]>([]);
  const [speed, setSpeedState] = useState(1);
  const [note, setNote] = useState<string | null>(null);
  const [waiting, setWaiting] = useState(false);
  const [noBangla, setNoBangla] = useState(false);
  const [supported, setSupported] = useState(true);

  const reader = useRef<Reader | null>(null);
  const o = useRef(opts);
  const gen = useRef(0);
  const s = useRef({ cur: 0, piece: 0, pieces: [] as string[], playing: false, waiting: false });

  useLayoutEffect(() => {
    o.current = opts;
  });

  // Leaving the page (or the router hiding it): stop speaking, drop a queued "next question", and show it stopped on return.
  useEffect(
    () => () => {
      gen.current++;
      s.current.playing = false;
      setPlaying(false);
      reader.current?.dispose();
      reader.current = null;
    },
    [],
  );

  function getReader() {
    if (!reader.current) reader.current = new Reader();
    return reader.current;
  }

  function setPlay(v: boolean) {
    s.current.playing = v;
    setPlaying(v);
  }

  function setWait(v: boolean) {
    s.current.waiting = v;
    setWaiting(v);
  }

  function speakPiece(g: number) {
    const r = getReader();
    r.speak(
      s.current.pieces[s.current.piece] ?? "",
      () => {
        if (g !== gen.current || !s.current.playing) return;
        pieceDone(g);
      },
      () => {
        if (g !== gen.current) return;
        setPlay(false);
        setNote("এই ব্রাউজারে পড়ে শোনানো যাচ্ছে না। Chrome বা Edge দিয়ে চেষ্টা করুন।");
      },
    );
  }

  function pieceDone(g: number) {
    if (s.current.piece + 1 < s.current.pieces.length) {
      s.current.piece++;
      setPiece(s.current.piece);
      speakPiece(g);
      return;
    }
    // Whole question heard: it counts as read, and the next one starts.
    const q = o.current.items[s.current.cur];
    if (q) o.current.onHeard?.(q);
    s.current.cur++;
    setCur(s.current.cur);
    setTimeout(() => {
      if (g === gen.current && s.current.playing) playCurrent();
    }, 600);
  }

  function playCurrent() {
    const g = ++gen.current;
    const i = s.current.cur;
    const q = o.current.items[i];
    if (!q) {
      if (o.current.more && o.current.loadMore) {
        if (!o.current.loading) o.current.loadMore();
        setWait(true);
        return;
      }
      setPlay(false);
      setNote(i === 0 ? "এখানে শোনার মতো কোনো প্রশ্ন নেই।" : "সব প্রশ্ন শোনা শেষ।");
      if (i > 0) o.current.onEnd?.();
      return;
    }
    setNote(null);
    const ps = questionSpeech(q, i + 1, { options: o.current.readOptions ?? true, explain: o.current.readExplain ?? false });
    s.current.pieces = ps;
    s.current.piece = 0;
    setPieces(ps);
    setPiece(0);
    o.current.onIndex?.(i);
    speakPiece(g);
  }

  // Waiting for the next page: go on when it is in (or say why not).
  const count = opts.items.length;
  const loading = !!opts.loading;
  const more = !!opts.more;
  useEffect(() => {
    if (!waiting || loading) return;
    setWait(false);
    if (!s.current.playing) return;
    if (s.current.cur < count || !more) playCurrent();
    else {
      setPlay(false);
      setNote("পরের প্রশ্ন লোড হয়নি, ইন্টারনেট দেখুন। ▶ চাপলে আবার চেষ্টা হবে।");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when the list finishes loading
  }, [waiting, loading, count, more]);

  function start(from = 0) {
    const r = getReader();
    setSupported(r.supported);
    setNoBangla(r.noBangla);
    setActive(true);
    if (!r.supported) return;
    // Voices often arrive a moment later: check again for the note.
    setTimeout(() => setNoBangla(getReader().noBangla), 800);
    s.current.cur = Math.max(0, from);
    setCur(s.current.cur);
    setPlay(true);
    playCurrent();
  }

  function stopPlaying() {
    gen.current++;
    reader.current?.stop();
    setPlay(false);
    setWait(false);
  }

  function toggle() {
    if (s.current.playing) return stopPlaying();
    setPlay(true);
    playCurrent();
  }

  function step(by: number) {
    const i = s.current.cur + by;
    const { items, more: hasMore } = o.current;
    if (i < 0 || (by > 0 && i >= items.length && !hasMore)) return;
    gen.current++;
    reader.current?.stop();
    s.current.cur = i;
    setCur(i);
    setNote(null);
    if (s.current.playing) playCurrent();
    else if (items[i]) o.current.onIndex?.(i);
  }

  function close() {
    stopPlaying();
    setActive(false);
    setNote(null);
  }

  function setSpeed(v: number) {
    setSpeedState(v);
    getReader().speed = v;
    if (s.current.playing && !s.current.waiting) {
      // Read the current piece again at the new speed.
      const g = ++gen.current;
      speakPiece(g);
    }
  }

  return {
    active,
    playing,
    waiting,
    cur,
    piece,
    pieces: pieces.length,
    speed,
    note,
    noBangla,
    supported,
    atEnd: !more && cur + 1 >= count,
    start,
    toggle,
    step,
    close,
    setSpeed,
  };
}

/** The player under the list (fixed to the bottom of the window while listening). */
export function ListenBar({ listen, items, title }: { listen: Listen; items: Question[]; title?: string }) {
  if (!listen.active) return null;
  const q = items[listen.cur];
  const iconBtn = "flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink hover:bg-bg disabled:opacity-35";
  return (
    <div role="region" aria-label="শুনে পড়ুন" className="fixed inset-x-0 bottom-0 z-40 px-3 pb-3 md:pb-5">
      <div className="mx-auto flex max-w-[860px] flex-col gap-2 rounded-2xl border border-line bg-surface/95 p-3 shadow-card backdrop-blur md:px-4">
        {!listen.supported ? (
          <p className="text-sm font-semibold text-brand">এই ব্রাউজারে পড়ে শোনানোর সুবিধা নেই। Chrome, Edge বা Safari-র নতুন ভার্সন দিয়ে চেষ্টা করুন।</p>
        ) : (
          listen.noBangla && (
            <p className="text-[13px] font-semibold leading-snug text-amber">
              এই ডিভাইসে বাংলা ভয়েস পাওয়া যায়নি, অন্য ভয়েসে পড়া হচ্ছে। Android-এ Chrome, বা কম্পিউটারে Edge ব্যবহার করলে বাংলা ভয়েস পাবেন।
            </p>
          )
        )}
        {listen.note && (
          <p role="status" className="text-[13px] font-semibold text-navy">
            {listen.note}
          </p>
        )}
        <div className="flex items-center gap-1.5 md:gap-2">
          <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${listen.playing ? "bg-brand-soft text-brand" : "bg-navy-soft text-navy"}`}>
            <Icon name={listen.playing ? "audioFull" : "audio"} size={20} />
          </span>
          <div className="flex min-w-0 flex-1 flex-col">
            <strong className="truncate text-[13.5px]">
              প্রশ্ন {bn(listen.cur + 1)}
              {listen.playing && listen.pieces > 1 ? `, অংশ ${bn(listen.piece + 1)}/${bn(listen.pieces)}` : ""}
              {title ? <span className="font-normal text-muted">, {title}</span> : null}
            </strong>
            <span className="truncate text-xs text-muted">{listen.waiting ? "পরের প্রশ্ন লোড হচ্ছে…" : q ? plainText(q.text) : "—"}</span>
          </div>
          <button type="button" aria-label="আগের প্রশ্ন" title="আগের প্রশ্ন" onClick={() => listen.step(-1)} disabled={listen.cur <= 0} className={iconBtn}>
            <Icon name="chevLeft" size={22} stroke={2.4} />
          </button>
          <button
            type="button"
            aria-label={listen.playing ? "থামান" : "চালান"}
            title={listen.playing ? "থামান" : "চালান"}
            onClick={listen.toggle}
            disabled={!listen.supported}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-navy text-surface shadow-card disabled:opacity-40"
          >
            <Icon name={listen.playing ? "pause" : "play"} size={20} />
          </button>
          <button type="button" aria-label="পরের প্রশ্ন" title="পরের প্রশ্ন" onClick={() => listen.step(1)} disabled={listen.atEnd} className={iconBtn}>
            <Icon name="chevRight" size={22} stroke={2.4} />
          </button>
          <label className="sr-only" htmlFor="listen-speed">
            গতি
          </label>
          <select
            id="listen-speed"
            value={listen.speed}
            onChange={(e) => listen.setSpeed(Number(e.target.value))}
            className="h-10 rounded-xl border border-line bg-surface px-1.5 text-sm font-bold text-navy"
          >
            {SPEEDS.map((v) => (
              <option key={v} value={v}>
                {bn(v)}x
              </option>
            ))}
          </select>
          <button type="button" aria-label="শোনা বন্ধ" title="বন্ধ" onClick={listen.close} className={`${iconBtn} text-muted`}>
            <Icon name="close" size={20} />
          </button>
        </div>
      </div>
    </div>
  );
}
