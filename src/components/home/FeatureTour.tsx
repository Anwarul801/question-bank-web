"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "@/components/ui/Icon";
import { bn } from "@/lib/bn";
import { lessMotion, useInView } from "@/lib/use-in-view";

const d = (s: number) => ({ "--d": `${s}s` }) as React.CSSProperties;

/* Each demo is drawn once when its feature opens (key={at} mounts it again), then stays in its finished state. */

function MeritDemo() {
  const rows = [["১১", "তানভীর", "৭৮.৫০"], ["১২", "আপনি", "৭৭.৭৫"], ["১৩", "নুসরাত", "৭৭.২৫"], ["১৪", "রাকিব", "৭৬.০০"]];
  return (
    <div className="flex w-full max-w-[380px] flex-col gap-4">
      <div className="flex items-center justify-between text-white/80">
        <span>বাকি সময়</span>
        <strong className="font-display text-3xl text-white">২৪:১৫</strong>
      </div>
      <span className="block h-1.5 overflow-hidden rounded bg-white/15">
        <span className="grow block h-full w-[62%] rounded bg-[#FF8A9B]" />
      </span>
      <ol className="flex flex-col gap-2">
        {rows.map(([n, name, mark], i) => (
          <li key={n} style={d(0.35 + (i === 1 ? 0.75 : i * 0.12))} className={`${i === 1 ? "pop bg-white text-[#0B1B33]" : "rise bg-white/10 text-white"} flex items-center gap-4 rounded-lg px-4 py-3`}>
            <strong className="w-7 font-display text-lg">{n}</strong>
            <span className="flex-1 font-semibold">{name}</span>
            <span>{mark}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function ListenDemo() {
  const words = "TCP সংযোগ তৈরি হয় তিন ধাপে: SYN, SYN-ACK আর ACK।".split(" ");
  const [w, setW] = useState(-1);
  useEffect(() => {
    if (lessMotion()) return;
    const t = setInterval(() => setW((x) => (x + 1) % (words.length + 2)), 420);
    return () => clearInterval(t);
  }, [words.length]);
  return (
    <div className="flex w-full max-w-[400px] flex-col items-center gap-8 text-center">
      <span aria-hidden="true" className="flex h-24 items-center gap-1.5">
        {[40, 64, 90, 52, 76, 96, 60, 84, 46, 70, 92, 56, 78, 44].map((h, i) => (
          <span key={i} style={{ height: h, ...d(-i * 0.13) }} className="wave w-1.5 rounded-full bg-[#FF8A9B]" />
        ))}
      </span>
      <p className="font-display text-2xl font-semibold leading-relaxed text-white/55">
        {words.map((x, i) => (
          <span key={i} className={`transition-colors ${i === w ? "text-white" : i < w ? "text-white/85" : ""}`}>
            {x}{" "}
          </span>
        ))}
      </p>
    </div>
  );
}

function MistakesDemo() {
  const rows = [["Subnetting", "আজ আবার", 0.38], ["Normalization", "৩ দিন পর", 0.72], ["সন্ধি বিচ্ছেদ", "শিখে ফেলেছেন", 1]] as const;
  return (
    <ul className="flex w-full max-w-[400px] flex-col gap-5">
      {rows.map(([name, when, v], i) => (
        <li key={name} style={d(i * 0.25)} className="rise flex flex-col gap-2 text-white">
          <span className="flex items-baseline justify-between gap-3">
            <strong className="text-lg">{name}</strong>
            <span className={v === 1 ? "font-semibold text-[#7FE0A6]" : "text-white/75"}>{when}</span>
          </span>
          <span className="block h-2.5 overflow-hidden rounded-full bg-white/15">
            <span style={{ width: `${v * 100}%`, ...d(0.3 + i * 0.25) }} className={`grow block h-full rounded-full ${v === 1 ? "bg-[#5FD38D]" : v > 0.5 ? "bg-[#F3C35B]" : "bg-[#FF8A9B]"}`} />
          </span>
        </li>
      ))}
    </ul>
  );
}

function WrittenDemo() {
  return (
    <div className="w-full max-w-[400px] rounded-sm bg-[#FFFDFD] bg-[linear-gradient(transparent_35px,#D9E4F2_36px)] bg-[size:100%_36px] px-5 pb-5 pt-1.5 text-[#1C3F94] shadow-xl">
      {["প্রশ্ন: Deadlock-এর শর্তগুলো লিখুন।", "১. Mutual exclusion", "২. Hold and wait", "৩. No preemption", "৪. Circular wait"].map((t, i) => (
        <p key={t} style={d(i * 0.45)} className={`rise h-9 truncate text-[17px] leading-9 ${i ? "font-semibold" : "text-[#0B1B33]"}`}>
          {t}
        </p>
      ))}
      <p style={d(2.4)} className="pop mt-9 inline-block rounded bg-[#E6F6ED] px-3 py-1 text-[15px] font-semibold text-[#0F7A3D]">
        মূল ৪টা পয়েন্ট আলাদা করা
      </p>
    </div>
  );
}

function JobDemo() {
  return (
    <div className="flex w-full max-w-[380px] flex-col gap-3">
      <div className="rounded-lg bg-white p-5 text-[#0B1B33]">
        <strong className="text-lg">সহকারী প্রোগ্রামার</strong>
        <ul className="mt-3 flex flex-col gap-2 text-[15px]">
          {["বয়স মিলেছে", "ডিগ্রি মিলেছে", "আবেদনের ৩ দিন বাকি"].map((t, i) => (
            <li key={t} style={d(0.3 + i * 0.35)} className="rise flex items-center gap-2.5">
              <Icon name={i < 2 ? "check" : "clock"} size={18} stroke={2.6} className={i < 2 ? "text-[#0F7A3D]" : "text-[#D01A3A]"} />
              {t}
            </li>
          ))}
        </ul>
      </div>
      <div style={d(1.7)} className="pop flex items-center gap-3 rounded-lg bg-white/15 px-4 py-3.5 text-white">
        <Icon name="bell" size={22} className="shrink-0" />
        <span className="text-[15px] leading-snug">
          <strong className="block">আজ আবেদনের শেষ দিন</strong>
          সহকারী প্রোগ্রামার, রাত ১১:৫৯ পর্যন্ত
        </span>
      </div>
    </div>
  );
}

function PlanDemo() {
  return (
    <div className="flex w-full max-w-[380px] flex-col gap-5 text-white">
      <p className="flex items-baseline gap-3">
        <strong className="font-display text-6xl leading-none">{bn(28)}</strong>
        <span className="text-lg text-white/80">দিন বাকি, দিনে {bn(45)}টা প্রশ্ন</span>
      </p>
      <div className="grid grid-cols-7 gap-2">
        {Array.from({ length: 28 }, (_, i) => (
          <span key={i} style={i < 11 ? d(0.2 + i * 0.09) : undefined} className={`flex aspect-square items-center justify-center rounded ${i < 11 ? "pop bg-[#5FD38D] font-bold text-[#06301A]" : i === 11 ? "border-2 border-white" : "bg-white/10 text-white/60"} text-sm`}>
            {bn(i + 1)}
          </span>
        ))}
      </div>
    </div>
  );
}

const FEATURES: { name: string; text: string; href: string; go: string; icon: IconName; Demo: () => React.ReactNode }[] = [
  { name: "মডেল ও লাইভ পরীক্ষা", text: "ঘড়ি, নেগেটিভ মার্কিং আর মেধাতালিকা। শেষে দেখবেন সবার মধ্যে আপনি কোথায়।", href: "/exams", go: "পরীক্ষা দিন", icon: "clock", Demo: MeritDemo },
  { name: "ভুলগুলো আবার পড়া", text: "যেটা ভুল করেছেন সেটা কয়েক দিন পরপর আবার সামনে আসে, যতক্ষণ না ঠিক হয়।", href: "/review", go: "রিভিশন খুলুন", icon: "refresh", Demo: MistakesDemo },
  { name: "লিখিত উত্তর", text: "উত্তরের সাথে মূল পয়েন্ট আলাদা করা, খাতায় কী লিখবেন এক নজরে বোঝা যায়।", href: "/questions?type=written", go: "লিখিত প্রশ্ন দেখুন", icon: "pen", Demo: WrittenDemo },
  { name: "শুনে শুনে পড়া", text: "প্রশ্ন, উত্তর আর ব্যাখ্যা পড়ে শোনায়। বাসে বা হাঁটতে হাঁটতেও পড়া চলে।", href: "/questions", go: "শুনে দেখুন", icon: "audioFull", Demo: ListenDemo },
  { name: "চাকরির শেষ তারিখ", text: "পদ ফলো করুন। যোগ্য কিনা মিলিয়ে দেখায়, আবেদন আর পরীক্ষার আগে মনে করায়।", href: "/circulars", go: "সার্কুলার দেখুন", icon: "bell", Demo: JobDemo },
  { name: "দিন ধরে পরিকল্পনা", text: "পরীক্ষার তারিখ দিন। কত দিন বাকি আর দিনে কতটা প্রশ্ন পড়তে হবে, হিসাব করে দেয়।", href: "/tools/planner", go: "পরিকল্পনা বানান", icon: "target", Demo: PlanDemo },
];
const EVERY = 7000;

/** The features, each shown working. Moves on by itself while on the screen, until the visitor picks one. */
export function FeatureTour() {
  const [ref, inView] = useInView<HTMLDivElement>(0.4);
  const [at, setAt] = useState(0);
  const [mine, setMine] = useState(false); // the visitor chose
  const [hold, setHold] = useState(false);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const [calm, setCalm] = useState(true);
  useEffect(() => {
    const id = requestAnimationFrame(() => setCalm(lessMotion()));
    return () => cancelAnimationFrame(id);
  }, []);
  const running = inView && !mine && !hold && !calm;

  useEffect(() => {
    if (!running) return;
    const t = setTimeout(() => setAt((x) => (x + 1) % FEATURES.length), EVERY);
    return () => clearTimeout(t);
  }, [running, at]);

  const pick = (i: number) => {
    setMine(true);
    setAt(i);
  };
  const onKey = (e: React.KeyboardEvent) => {
    const by = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
    if (!by) return;
    e.preventDefault();
    const n = (at + by + FEATURES.length) % FEATURES.length;
    pick(n);
    tabs.current[n]?.focus();
  };
  const f = FEATURES[at];

  return (
    <section className="reveal container-x pt-24">
      <h2 className="mb-8 text-3xl font-bold leading-tight md:text-[44px]">পড়া থেকে মেধাতালিকা, সব এক জায়গায়</h2>
      <div ref={ref} className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]" onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)}>
        <div role="tablist" aria-label="ফিচার" aria-orientation="vertical" onKeyDown={onKey} className="-mx-6 flex gap-2 overflow-x-auto px-6 pb-1 [scrollbar-width:none] lg:mx-0 lg:flex-col lg:gap-0 lg:overflow-visible lg:p-0">
          {FEATURES.map((x, i) => {
            const on = i === at;
            return (
              <button
                key={x.name}
                ref={(el) => {
                  tabs.current[i] = el;
                }}
                id={`ft-${i}`}
                type="button"
                role="tab"
                aria-selected={on}
                aria-controls="ft-panel"
                tabIndex={on ? 0 : -1}
                onClick={() => pick(i)}
                className={`relative flex shrink-0 items-center gap-3 rounded-lg px-4 py-3 text-left transition-colors lg:rounded-none lg:border-b lg:border-line lg:px-2 lg:py-[18px] ${on ? "bg-navy-soft text-navy lg:bg-transparent" : "text-muted hover:text-ink"}`}
              >
                <Icon name={x.icon} size={22} className="shrink-0" />
                <span className="whitespace-nowrap font-display text-base font-bold lg:text-xl">{x.name}</span>
                {on && <span aria-hidden="true" key={`${at}${running}`} style={running ? { animation: `drain ${EVERY}ms linear both` } : undefined} className="absolute inset-x-0 -bottom-px hidden h-0.5 origin-left bg-red lg:block" />}
              </button>
            );
          })}
        </div>

        <div id="ft-panel" role="tabpanel" aria-labelledby={`ft-${at}`} className="flex flex-col overflow-hidden rounded-2xl bg-deep text-white">
          <div aria-hidden="true" key={at} className="flex min-h-[340px] flex-1 items-center justify-center px-6 py-9 sm:min-h-[370px]">
            <f.Demo />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 bg-deeper px-6 py-5 sm:px-8">
            <p className="min-h-[3.4em] min-w-0 flex-[1_1_300px] text-base leading-relaxed text-white/85 sm:min-h-0">{f.text}</p>
            <Link href={f.href} className="flex h-11 shrink-0 items-center rounded-lg bg-white px-5 font-bold text-deep hover:text-deep">
              {f.go}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
