"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/Icon";

// TODO: load from the API (a daily question endpoint) once it exists.
const Q = {
  subject: "Computer Networking · TCP/IP",
  text: "TCP/IP মডেলের কোন লেয়ারে IP প্রোটোকল কাজ করে?",
  options: [
    ["ক", "Application"],
    ["খ", "Transport"],
    ["গ", "Internet"],
    ["ঘ", "Network Access"],
  ],
  correct: 2,
  explanation: "IP প্রোটোকল Internet লেয়ারে কাজ করে। এই লেয়ার প্যাকেটের লজিক্যাল ঠিকানা আর রাউটিং দেখে।",
  askedIn: ["বাংলাদেশ ব্যাংক AD (ICT)", "BSC সহকারী প্রোগ্রামার"],
};

const POINTS = ["প্রতিটা উত্তরের বাংলা ব্যাখ্যা", "কোন পরীক্ষায় কত সালে এসেছে", "শুনে পড়া আর বুকমার্ক"];

export function DailyQuestion() {
  const [picked, setPicked] = useState<number | null>(null);
  const answered = picked !== null;

  return (
    <section className="container-x flex flex-wrap items-center gap-12 pt-24">
      <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-4.5">
        <span className="self-start rounded-full bg-brand-soft px-3.5 py-1 text-[13px] font-bold text-brand">এখনই চেষ্টা করুন</span>
        <h2 className="text-3xl font-bold leading-tight md:text-[40px]">
          প্রতিটা উত্তরের সাথে
          <br />
          বাংলায় ব্যাখ্যা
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

      <div className="flex min-w-0 flex-[1_1_480px] flex-col gap-4 rounded-3xl border border-line bg-surface p-7 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-full bg-navy-soft px-3 py-1 text-[13px] font-bold text-navy">আজকের প্রশ্ন</span>
          <span className="text-[13px] text-muted">{Q.subject}</span>
        </div>
        <p className="text-[21px] font-semibold leading-normal">{Q.text}</p>
        <div className="flex flex-col gap-2.5">
          {Q.options.map(([key, text], i) => {
            const right = answered && i === Q.correct;
            const wrong = answered && i === picked && i !== Q.correct;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setPicked(i)}
                className={`flex min-h-[54px] w-full items-center gap-3.5 rounded-[14px] border px-3.5 py-2 text-left text-base transition ${
                  right ? "border-ok bg-ok-soft" : wrong ? "border-brand bg-brand-soft" : "border-line bg-surface hover:border-navy"
                }`}
              >
                <span
                  className={`flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[10px] font-bold ${
                    right ? "bg-ok text-white" : wrong ? "bg-brand text-white" : "bg-navy-soft text-navy"
                  }`}
                >
                  {key}
                </span>
                {text}
              </button>
            );
          })}
        </div>
        <div aria-live="polite">
          {answered ? (
            <div className="rounded-[14px] bg-ok-soft px-4 py-3.5 text-[15px] leading-relaxed">
              <strong className="text-ok">
                সঠিক উত্তর: ({Q.options[Q.correct][0]}) {Q.options[Q.correct][1]}
              </strong>
              <br />
              {Q.explanation}
            </div>
          ) : (
            <p className="text-sm text-muted">একটা অপশনে ক্লিক করুন, লগইন লাগবে না।</p>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3.5">
          <div className="flex flex-wrap items-center gap-1.5 text-[13px] text-muted">
            এসেছে:
            {Q.askedIn.map((a, i) => (
              <span key={i} className="rounded-lg bg-navy-soft px-2.5 py-0.5 text-ink">
                {a}
              </span>
            ))}
          </div>
          <div className="flex gap-1.5">
            <button type="button" aria-label="প্রশ্ন ও উত্তর শুনুন" className="flex h-11 w-11 items-center justify-center rounded-xl border border-line">
              <Icon name="audioFull" size={18} />
            </button>
            <button type="button" aria-label="বুকমার্ক করুন" className="flex h-11 w-11 items-center justify-center rounded-xl border border-line">
              <Icon name="bookmark" size={18} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
