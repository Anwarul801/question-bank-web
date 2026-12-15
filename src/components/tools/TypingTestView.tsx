"use client";

import { useEffect, useRef, useState } from "react";
import { btn, PageBody, PageHead } from "@/components/ui/kit";
import { Icon } from "@/components/ui/Icon";
import { bn } from "@/lib/bn";
import { Hero, HeroStat, Seg } from "./shared";

const BN_PASSAGES = [
  "বাংলাদেশ একটি নদীমাতৃক দেশ। এ দেশের মানুষ পরিশ্রমী ও অতিথিপরায়ণ। সরকারি চাকরির পরীক্ষায় ভালো করতে হলে নিয়মিত পড়াশোনা ও অনুশীলনের কোনো বিকল্প নেই।",
  "তথ্যপ্রযুক্তির উন্নয়নের ফলে অফিসের অধিকাংশ কাজ এখন কম্পিউটারে হয়। তাই দ্রুত ও নির্ভুলভাবে বাংলা টাইপ করতে পারা একজন অফিস সহায়কের জন্য খুব জরুরি দক্ষতা।",
  "সময়ের কাজ সময়ে করা একটি ভালো অভ্যাস। যে ব্যক্তি সময়ের মূল্য বোঝে, সে জীবনে সফল হয়। প্রতিদিন অল্প অল্প করে অনুশীলন করলে টাইপিং গতি অবশ্যই বাড়বে।",
];

const EN_PASSAGES = [
  "Regular practice is the key to success in any competitive examination. Read the questions carefully, manage your time well and do not leave easy marks behind.",
  "A computer operator must type quickly and accurately. Office letters, notices and reports are prepared every day, so good typing speed saves time for everyone.",
  "Digital services have changed the way government offices work. Most services are now online, and skilled young people are needed to run these systems smoothly.",
];

const SECONDS = 60;

export function TypingTestView() {
  const [bangla, setBangla] = useState(true);
  const [p, setP] = useState(0);
  const [typed, setTyped] = useState("");
  const [left, setLeft] = useState(SECONDS);
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);

  const list = bangla ? BN_PASSAGES : EN_PASSAGES;
  const passage = list[p];

  // The clock runs from the first key until time is up.
  useEffect(() => {
    if (!started || finished) return;
    const t = setInterval(() => {
      setLeft((l) => {
        if (l <= 1) {
          setFinished(true);
          return 0;
        }
        return l - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [started, finished]);

  const reset = (next = false, lang = bangla) => {
    if (next) setP((x) => (x + 1) % (lang ? BN_PASSAGES : EN_PASSAGES).length);
    setTyped("");
    setLeft(SECONDS);
    setStarted(false);
    setFinished(false);
    setTimeout(() => box.current?.focus(), 0);
  };

  const setLanguage = (b: boolean) => {
    setBangla(b);
    setP(0);
    reset(false, b);
  };

  const onType = (v: string) => {
    if (finished) return;
    if (!started) setStarted(true);
    const capped = v.slice(0, passage.length);
    setTyped(capped);
    if (capped.length >= passage.length) setFinished(true);
  };

  // (words per minute, accuracy %)
  let right = 0;
  for (let i = 0; i < typed.length && i < passage.length; i++) if (typed[i] === passage[i]) right++;
  const used = Math.max(SECONDS - left, 1);
  const wpm = Math.round(right / 5 / (used / 60));
  const acc = typed.length ? Math.round((right * 100) / typed.length) : 0;
  const good = wpm >= (bangla ? 20 : 30);

  return (
    <>
      <PageHead icon="keyboard" title="টাইপিং টেস্ট" sub="বাংলা ও ইংরেজি টাইপিং স্পিড (WPM) আর নির্ভুলতা যাচাই করুন।" />
      <PageBody>
        <div className="mx-auto flex w-full max-w-[880px] flex-col gap-4">
          <Seg labels={["বাংলা (ইউনিকোড)", "English"]} value={bangla ? 0 : 1} onChange={(i) => setLanguage(i === 0)} className="max-w-[420px]" />

          <Hero>
            <div className="flex gap-2.5">
              <HeroStat value={bn(left)} label="সেকেন্ড" accent={left <= 10 && started && !finished} />
              <HeroStat value={bn(wpm)} label="WPM" accent />
              <HeroStat value={`${bn(acc)}%`} label="নির্ভুল" />
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
              <div className="h-full rounded-full bg-[#FFC56B] transition-[width] duration-1000 ease-linear" style={{ width: `${(left / SECONDS) * 100}%` }} />
            </div>
          </Hero>

          <div
            className={`select-none rounded-[20px] border border-line bg-surface p-5 text-[19px] leading-[2] md:p-6 md:text-[21px] ${bangla ? "" : "font-mono tracking-wide"}`}
            onClick={() => box.current?.focus()}
          >
            {passage.split("").map((ch, i) => {
              const done = i < typed.length;
              const ok = done && typed[i] === ch;
              const cls = done ? (ok ? "text-ok" : "rounded-sm bg-brand-soft text-brand") : i === typed.length ? "rounded-sm bg-navy-soft text-ink underline decoration-navy decoration-2 underline-offset-4" : "text-muted";
              return (
                <span key={i} className={cls}>
                  {ch}
                </span>
              );
            })}
          </div>

          <textarea
            ref={box}
            value={typed}
            disabled={finished}
            onChange={(e) => onType(e.target.value)}
            onPaste={(e) => e.preventDefault()}
            rows={4}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            lang={bangla ? "bn" : "en"}
            placeholder={started ? "" : "এখানে টাইপ শুরু করলেই ঘড়ি চালু হবে…"}
            className="w-full resize-none rounded-[20px] border border-line bg-surface p-5 text-[18px] leading-relaxed outline-none focus:border-navy disabled:opacity-70"
          />

          {finished && (
            <div className={`flex flex-col items-center gap-1.5 rounded-[20px] p-5 text-center ${good ? "bg-ok-soft text-ok" : "bg-amber-soft text-amber"}`}>
              <strong className="text-lg">
                আপনার গতি {bn(wpm)} শব্দ/মিনিট · নির্ভুলতা {bn(acc)}%
              </strong>
              <span className="text-[15px]">{good ? "চমৎকার! অফিস সহায়ক / কম্পিউটার অপারেটর পরীক্ষার জন্য ভালো গতি।" : "আরও অনুশীলন দরকার। প্রতিদিন ১০ মিনিট টাইপ করুন।"}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <button type="button" onClick={() => reset()} className={`${btn.ghost} h-12`}>
              <Icon name="redo" size={17} /> আবার
            </button>
            <button type="button" onClick={() => reset(true)} className={`${btn.primary} h-12`}>
              <Icon name="arrow" size={17} /> নতুন অনুচ্ছেদ
            </button>
          </div>
          <p className="text-center text-[13px] leading-relaxed text-muted">
            বাংলার জন্য কম্পিউটারে অভ্র / বিজয় ইউনিকোড বা ফোনে বাংলা কিবোর্ড (যেমন Gboard বাংলা) চালু করুন। WPM = প্রতি মিনিটে সঠিক অক্ষর ÷ ৫।
          </p>
        </div>
      </PageBody>
    </>
  );
}
