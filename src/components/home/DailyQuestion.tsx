"use client";

import { useEffect, useRef, useState } from "react";
import { useProgress } from "@/components/study/ProgressProvider";
import { questionSpeech, Reader } from "@/components/study/speech";
import { Html, Skeleton } from "@/components/ui/kit";
import { Icon } from "@/components/ui/Icon";
import { useSaved } from "@/lib/saved";
import type { Question } from "@/lib/types";
import { useHome } from "./HomeData";

const POINTS = ["সঠিক উত্তরের সাথে ব্যাখ্যা", "কোন পরীক্ষায় কত সালে এসেছে", "শুনে পড়া আর বুকমার্ক"];
const LETTER: Record<string, string> = { A: "ক", B: "খ", C: "গ", D: "ঘ", E: "ঙ" };

/** Today's question of the active track (one a day, the same for everyone). Hidden when there is none. */
export function DailyQuestion() {
  const { home, loading } = useHome();
  const q = home?.daily_question;
  if (!q && !loading) return null;

  return (
    <section className="container-x flex flex-wrap items-center gap-12 pt-24">
      <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-4.5">
        <span className="self-start rounded-full bg-brand-soft px-3.5 py-1 text-[13px] font-bold text-brand">এখনই চেষ্টা করুন</span>
        <h2 className="text-3xl font-bold leading-tight md:text-[40px]">
          উত্তরের সাথে
          <br />
          ব্যাখ্যাও পড়ুন
        </h2>
        <p className="text-[17px] leading-relaxed text-muted">
          শুধু সঠিক উত্তর না, কেন সঠিক সেটাও। প্রশ্নটা আগে কোন কোন পরীক্ষায় এসেছে দেখে বুঝবেন কোনটা বেশি গুরুত্বপূর্ণ।
        </p>
        <ul className="flex flex-col gap-3">
          {POINTS.map((p) => (
            <li key={p} className="flex items-center gap-3 text-base">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ok-soft text-ok">
                <Icon name="check" size={14} stroke={3.5} />
              </span>
              {p}
            </li>
          ))}
        </ul>
      </div>
      <div className="min-w-0 flex-[1_1_480px]">{q ? <Card key={q.id} q={q} /> : <Skeleton rows={2} />}</div>
    </section>
  );
}

function Card({ q }: { q: Question }) {
  const [picked, setPicked] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const reader = useRef<Reader | null>(null);
  const { has, toggle } = useSaved();
  const { answer } = useProgress();
  const answered = picked !== null;
  const saved = has(q.id);
  const right = q.options.find((o) => o.key === q.correct);

  useEffect(() => () => reader.current?.dispose(), []);

  const pick = (key: string) => {
    if (answered) return;
    setPicked(key);
    answer(q, key === q.correct);
  };

  const listen = () => {
    const r = (reader.current ??= new Reader());
    if (playing) {
      r.stop();
      setPlaying(false);
      return;
    }
    // The right answer is read only after the visitor has answered.
    const parts = questionSpeech(q, 1, { answer: answered, explain: answered });
    const say = (i: number) => (i < parts.length ? r.speak(parts[i], () => say(i + 1), () => setPlaying(false)) : setPlaying(false));
    setPlaying(true);
    say(0);
  };

  const tool = "flex h-11 w-11 items-center justify-center rounded-xl border";
  return (
    <div className="flex flex-col gap-4 rounded-3xl border border-line bg-surface p-7 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="rounded-full bg-navy-soft px-3 py-1 text-[13px] font-bold text-navy">আজকের প্রশ্ন</span>
        <span className="text-[13px] text-muted">{[q.subject?.name, q.topic?.name].filter(Boolean).join(" · ")}</span>
      </div>
      <Html html={q.text} className="text-[21px] font-semibold leading-normal" />
      {q.image && (
        // eslint-disable-next-line @next/next/no-img-element -- image from the API host
        <img src={q.image} alt="" className="max-h-80 max-w-full self-start rounded-lg" />
      )}
      <div className="flex flex-col gap-2.5">
        {q.options.map((o) => {
          const ok = answered && o.key === q.correct;
          const wrong = answered && o.key === picked && !ok;
          return (
            <button
              key={o.key}
              type="button"
              onClick={() => pick(o.key)}
              disabled={answered}
              className={`flex min-h-[54px] w-full items-center gap-3.5 rounded-[14px] border px-3.5 py-2 text-left text-base transition ${
                ok ? "border-ok bg-ok-soft" : wrong ? "border-brand bg-brand-soft" : "border-line bg-surface enabled:hover:border-navy"
              }`}
            >
              <span
                className={`flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[10px] font-bold ${
                  ok ? "bg-ok text-white" : wrong ? "bg-brand text-white" : "bg-navy-soft text-navy"
                }`}
              >
                {LETTER[o.key] ?? o.key}
              </span>
              <Html html={o.text} className="min-w-0 flex-1" />
            </button>
          );
        })}
      </div>
      <div aria-live="polite">
        {answered ? (
          <div className="rounded-[14px] bg-ok-soft px-4 py-3.5 text-[15px] leading-relaxed">
            {right && (
              <div className="flex flex-wrap gap-1 font-bold text-ok">
                সঠিক উত্তর: ({LETTER[right.key] ?? right.key}) <Html html={right.text} />
              </div>
            )}
            <Html html={q.explanation} />
          </div>
        ) : (
          <p className="text-sm text-muted">একটা অপশনে ক্লিক করুন, লগইন লাগবে না।</p>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3.5">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5 text-[13px] text-muted">
          {!!q.asked_in?.length && (
            <>
              এসেছে:
              {q.asked_in.slice(0, 3).map((a) => (
                <span key={a.id} className="rounded-lg bg-navy-soft px-2.5 py-0.5 text-ink">
                  {a.label}
                </span>
              ))}
            </>
          )}
        </div>
        <div className="flex gap-1.5">
          <button type="button" aria-pressed={playing} aria-label={playing ? "শোনা থামান" : "প্রশ্ন শুনুন"} onClick={listen} className={`${tool} ${playing ? "border-navy bg-navy-soft text-navy" : "border-line"}`}>
            <Icon name={playing ? "pause" : "audioFull"} size={18} />
          </button>
          <button type="button" aria-pressed={saved} aria-label={saved ? "বুকমার্ক সরান" : "বুকমার্ক করুন"} onClick={() => toggle(q)} className={`${tool} ${saved ? "border-navy bg-navy-soft text-navy" : "border-line"}`}>
            <Icon name="bookmark" size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
