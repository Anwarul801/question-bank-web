"use client";

import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { RequireLogin } from "@/components/auth/RequireLogin";
import { useActiveTrack } from "@/components/track/TrackProvider";
import { btn, ExamSelect, Html, PageBody, PageHead } from "@/components/ui/kit";
import { Icon } from "@/components/ui/Icon";
import { bn } from "@/lib/bn";
import type { Question } from "@/lib/types";
import { OptionRow, practiceSet, Seg, useToast } from "./shared";

const ROUNDS = 10;
const SECS = 15;
const BOTS = ["রাফি (বট)", "তানহা (বট)", "সাকিব (বট)"];
const LEVELS = ["সহজ", "মাঝারি", "কঠিন"];

/** 0 … n-1 (used only inside timers, never while rendering) */
const rnd = (n: number) => Math.floor(Math.random() * n);
const chance = (p: number) => Math.random() < p;

/**
 * Quick 10-round quiz against a practice opponent (in the browser): 15 s per question,
 * faster right answers score more. Live battles with friends need the server and come later.
 */
export function BattleView() {
  return (
    <RequireLogin title="কুইজ ব্যাটল খেলতে লগইন করুন" sub="লগইন করে প্রতিপক্ষের সাথে ১০ রাউন্ডের দ্রুত কুইজ খেলুন।">
      <Battle />
    </RequireLogin>
  );
}

function Battle() {
  const { user } = useAuth();
  const track = useActiveTrack();
  const toast = useToast();
  const [qs, setQs] = useState<Question[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [i, setI] = useState(0);
  const [me, setMe] = useState(0);
  const [bot, setBot] = useState(0);
  const [left, setLeft] = useState(SECS);
  const [picked, setPicked] = useState<string | null>(null);
  const [botPick, setBotPick] = useState<string | null>(null);
  const [level, setLevel] = useState(1);

  // Mirrors for timer callbacks.
  const r = useRef({ i: 0, left: SECS, picked: null as string | null, botPick: null as string | null, qs: null as Question[] | null, level: 1 });
  const timers = useRef<{ tick?: ReturnType<typeof setInterval>; bot?: ReturnType<typeof setTimeout>; later: ReturnType<typeof setTimeout>[] }>({ later: [] });

  const clearAll = () => {
    const t = timers.current;
    if (t.tick) clearInterval(t.tick);
    if (t.bot) clearTimeout(t.bot);
    t.later.forEach(clearTimeout);
    timers.current = { later: [] };
  };
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      clearAll();
    };
  }, []);

  const later = (fn: () => void, ms: number) => timers.current.later.push(setTimeout(fn, ms));

  const next = (idx: number) => {
    if (r.current.i !== idx || !r.current.qs) return;
    clearAll();
    r.current.i = idx + 1;
    setI(idx + 1);
    if (idx + 1 < r.current.qs.length) later(() => round(idx + 1), 300);
  };

  const maybeNext = (idx: number) => {
    if (r.current.picked !== null && r.current.botPick !== null) {
      if (timers.current.tick) clearInterval(timers.current.tick);
      later(() => next(idx), 1400);
    }
  };

  const round = (idx: number) => {
    clearAll();
    const list = r.current.qs;
    if (!list || idx >= list.length) return;
    Object.assign(r.current, { left: SECS, picked: null, botPick: null });
    setLeft(SECS);
    setPicked(null);
    setBotPick(null);
    const q = list[idx];
    const lv = r.current.level;
    // Opponent: answers after 3–12 s; right 55 / 70 / 85 % of the time by level.
    const acc = [0.55, 0.7, 0.85][lv];
    const at = 3 + rnd(9 - lv * 2);
    timers.current.bot = setTimeout(() => {
      if (r.current.i !== idx || r.current.botPick !== null) return;
      const right = chance(acc);
      const wrongs = q.options.filter((o) => o.key !== q.correct);
      const pick = right || !wrongs.length ? (q.correct ?? "") : wrongs[rnd(wrongs.length)].key;
      r.current.botPick = pick;
      setBotPick(pick);
      if (right) setBot((b) => b + 10 + (SECS - at));
      maybeNext(idx);
    }, at * 1000);
    timers.current.tick = setInterval(() => {
      if (r.current.left <= 1) {
        r.current.left = 0;
        setLeft(0);
        if (timers.current.tick) clearInterval(timers.current.tick);
        if (timers.current.bot) clearTimeout(timers.current.bot);
        later(() => next(idx), 1200); // show the right answer a moment
      } else {
        r.current.left -= 1;
        setLeft(r.current.left);
      }
    }, 1000);
  };

  const start = async () => {
    setLoading(true);
    try {
      const list = await practiceSet({ track_id: track.id }, ROUNDS);
      if (!alive.current) return; // left the page while the set loaded: start no timers
      if (!list.length) return toast.show("এই ট্র্যাকে যথেষ্ট MCQ নেই।", true);
      r.current = { i: 0, left: SECS, picked: null, botPick: null, qs: list, level };
      setQs(list);
      setI(0);
      setMe(0);
      setBot(0);
      round(0);
      window.scrollTo({ top: 0 });
    } catch (e) {
      toast.show((e as Error).message, true);
    } finally {
      setLoading(false);
    }
  };

  const pick = (key: string) => {
    const list = r.current.qs;
    if (!list || r.current.picked !== null || r.current.left === 0) return;
    const idx = r.current.i;
    const q = list[idx];
    r.current.picked = key;
    setPicked(key);
    if (key === q.correct) setMe((m) => m + 10 + r.current.left);
    maybeNext(idx);
  };

  const quit = () => {
    clearAll();
    if (!r.current.qs) return;
    r.current.i = r.current.qs.length;
    setI(r.current.qs.length);
  };

  const first = (user?.name ?? "").trim().split(/\s+/)[0];
  const meName = first || "আপনি";
  const botName = BOTS[level];
  const over = qs !== null && i >= qs.length;

  const side = (name: string, score: number, color: string, glow: boolean) => (
    <div className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
      <span className={`flex h-16 w-16 items-center justify-center rounded-full border-[3px] border-white text-2xl font-bold text-white shadow-lg ${color} ${glow ? "ring-4 ring-[#FFC56B]/60" : ""}`}>
        {[...name][0]}
      </span>
      <span className="max-w-full truncate font-semibold text-white">{name}</span>
      <span className={`text-3xl font-bold tabular-nums ${glow ? "text-[#FFC56B]" : "text-white"}`}>{bn(score)}</span>
    </div>
  );

  if (!qs || over) {
    const finished = qs !== null;
    const won = me > bot;
    const tie = me === bot;
    return (
      <>
        <PageHead icon="bolt" title="কুইজ ব্যাটল" sub="১০ রাউন্ড, প্রতি প্রশ্নে ১৫ সেকেন্ড, দ্রুত সঠিক উত্তরে বেশি পয়েন্ট" />
        <PageBody>
          <div className="mx-auto flex w-full max-w-[720px] flex-col gap-5">
            <div className="relative overflow-hidden rounded-2xl bg-linear-to-br from-deep to-deeper p-6 text-white md:p-8">
              <div aria-hidden="true" className="pointer-events-none absolute -left-20 -top-20 h-60 w-60 rounded-full bg-ok/20 blur-2xl" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-20 -right-20 h-60 w-60 rounded-full bg-red/25 blur-2xl" />
              <div className="relative flex flex-col items-center gap-5">
                {finished && (
                  <div className="flex flex-col items-center gap-2 text-center">
                    <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/10 text-[#FFC56B]">
                      <Icon name={won ? "trophy" : tie ? "heart" : "target"} size={32} />
                    </span>
                    <strong className="text-2xl md:text-3xl">{won ? "আপনি জিতেছেন!" : tie ? "ড্র হয়েছে" : "এবার হেরে গেলেন"}</strong>
                  </div>
                )}
                <div className="flex w-full items-center gap-3">
                  {side(meName, me, "bg-ok", finished && won)}
                  <span className="text-2xl font-black italic text-white/70">VS</span>
                  {side(botName, bot, "bg-red", finished && !won && !tie)}
                </div>
                {!finished && <p className="text-center text-[14px] text-white/80">১০ রাউন্ড, প্রতি প্রশ্নে ১৫ সেকেন্ড, দ্রুত সঠিক উত্তরে বেশি পয়েন্ট</p>}
              </div>
            </div>

            <div className="flex flex-col gap-5 rounded-xl border border-line bg-surface p-6">
              <ExamSelect />
              <div className="flex flex-col gap-2.5">
                <span className="text-sm font-bold">প্রতিপক্ষের মান</span>
                <Seg labels={LEVELS} value={level} onChange={setLevel} />
              </div>
              <button type="button" onClick={start} disabled={loading} className={`${btn.primary} h-13 text-[16px]`}>
                {loading ? <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : <Icon name="bolt" size={18} />}
                {finished ? "আবার খেলুন" : "ব্যাটল শুরু"}
              </button>
            </div>

            <div className="flex items-start gap-3 rounded-xl bg-navy-soft p-4.5 text-navy">
              <Icon name="user" size={20} className="mt-0.5 shrink-0" />
              <p className="text-[14px] leading-relaxed">বন্ধুকে চ্যালেঞ্জ আর সাপ্তাহিক লিগ সার্ভারে চালু হলে আসবে। এখন প্র্যাকটিস প্রতিপক্ষের সাথে খেলুন।</p>
            </div>
          </div>
        </PageBody>
        {toast.node}
      </>
    );
  }

  const q = qs[i];
  const reveal = (picked !== null && botPick !== null) || left === 0;
  const ringColor = left <= 5 ? "#D01A3A" : "#FFC56B";
  const R = 28;
  const C = 2 * Math.PI * R;

  return (
    <div className="container-x max-w-[760px] pb-18 pt-7">
      <div className="mb-4 flex items-center justify-between">
        <strong className="text-xl">
          রাউন্ড {bn(i + 1)} / {bn(qs.length)}
        </strong>
        <button type="button" onClick={quit} className="text-sm font-semibold text-muted hover:text-brand">
          শেষ করুন
        </button>
      </div>
      <div className="relative overflow-hidden rounded-2xl bg-linear-to-br from-deep to-deeper px-4 py-5 text-white">
        <div className="flex items-center gap-2">
          {side(meName, me, "bg-ok", false)}
          <div className="relative h-[72px] w-[72px] shrink-0">
            <svg viewBox="0 0 64 64" className="h-full w-full -rotate-90" aria-hidden="true">
              <circle cx="32" cy="32" r={R} fill="none" stroke="rgba(255,255,255,.15)" strokeWidth="5" />
              <circle cx="32" cy="32" r={R} fill="none" stroke={ringColor} strokeWidth="5" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - left / SECS)} className="transition-[stroke-dashoffset] duration-1000 ease-linear" />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-2xl font-bold tabular-nums">{bn(left)}</span>
          </div>
          {side(botName, bot, "bg-red", false)}
        </div>
        <div className="mt-4 flex gap-1">
          {qs.map((_, k) => (
            <span key={k} className={`h-1.5 flex-1 rounded-full ${k < i ? "bg-white/70" : k === i ? "bg-[#FFC56B]" : "bg-white/15"}`} />
          ))}
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-4 rounded-xl border border-line bg-surface p-5 md:p-6">
        <div className="text-[18px] font-semibold leading-relaxed">
          <Html html={q.text} />
        </div>
        <div className="flex flex-col gap-2.5">
          {q.options.map((o) => (
            <OptionRow
              key={o.key}
              k={o.key}
              html={o.text}
              state={!reveal ? (picked === o.key ? "selected" : "plain") : o.key === q.correct ? "correct" : picked === o.key ? "wrong" : "plain"}
              onClick={picked === null && left > 0 ? () => pick(o.key) : undefined}
              badge={
                reveal && botPick === o.key ? (
                  <span className="absolute -top-2.5 right-3 rounded-full bg-red px-2.5 py-0.5 text-[12px] font-bold text-white shadow">{botName.split(" ")[0]}</span>
                ) : undefined
              }
            />
          ))}
        </div>
        {picked !== null && botPick === null && left > 0 && <p className="animate-pulse text-center text-[14px] text-muted">প্রতিপক্ষ ভাবছে…</p>}
        {left === 0 && picked === null && <p className="text-center text-[14px] font-semibold text-brand">সময় শেষ!</p>}
      </div>
      {toast.node}
    </div>
  );
}
