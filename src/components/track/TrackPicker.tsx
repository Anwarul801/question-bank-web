"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon, iconFromRemix, tone } from "@/components/ui/Icon";
import { bn } from "@/lib/bn";
import { descendants, describe, label } from "@/lib/tracks";
import { useTrack } from "./TrackProvider";

/** Step 1: job or admission · Step 2: category · Step 3: post / sub-track. */
export function TrackPicker() {
  const { groups, picked, pick } = useTrack();
  const [g, setG] = useState(0);
  const [c, setC] = useState(0);

  const group = groups[g];
  const cat = group?.cats[c];
  if (!group || !cat) return null;

  const kids = cat.children ?? [];
  const pickedId = picked?.id;
  const inCard = (id: number, under: number[]) => pickedId === id || under.includes(pickedId ?? -1);

  const steps = [
    { n: "১", name: "ধরন", done: true },
    { n: "২", name: "বিভাগ", done: true },
    { n: "৩", name: "পদ বা ভাগ", done: !!picked && picked.path.length > 1 },
  ];

  return (
    <section id="pick" className="container-x scroll-mt-24 pt-24">
      <div className="mb-8 flex flex-col items-center gap-2.5 text-center">
        <span className="rounded-full bg-navy-soft px-3.5 py-1 text-[13px] font-bold text-navy">শুরু এখান থেকে · ঐচ্ছিক</span>
        <h2 className="text-3xl font-bold leading-tight md:text-[40px]">কোন পরীক্ষার প্রস্তুতি নিচ্ছেন?</h2>
        <p className="max-w-[640px] text-[17px] leading-relaxed text-muted">
          ধরন, বিভাগ আর পদ বাছাই করুন। প্রশ্ন, মডেল টেস্ট আর সার্কুলার সেই অনুযায়ী সাজানো হবে। না করলেও সব দেখতে পারবেন।
        </p>
      </div>

      <div className="overflow-hidden rounded-[28px] border border-line bg-surface shadow-card">
        {/* Top bar: group tabs + stepper */}
        <div className="flex flex-wrap items-center justify-between gap-3.5 border-b border-line px-5 py-4">
          <div role="tablist" aria-label="প্রস্তুতির ধরন" className="flex gap-1.5 rounded-2xl border border-line bg-bg p-1.5">
            {groups.map((gr, i) => {
              const on = i === g;
              return (
                <button
                  key={gr.key}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => {
                    setG(i);
                    setC(0);
                  }}
                  className={`flex h-12 items-center gap-2 rounded-xl px-4 text-[15px] font-semibold transition ${
                    on ? "bg-surface text-ink shadow-[0_2px_10px_rgba(11,27,51,.1)]" : "text-muted hover:text-ink"
                  }`}
                >
                  <Icon name={gr.key === "job" ? "job" : "grad"} size={18} />
                  {gr.name}
                  <span className={`rounded-full px-2 py-0.5 text-xs ${on ? "bg-navy-soft text-navy" : ""}`}>
                    {bn(gr.cats.length)}টি বিভাগ
                  </span>
                </button>
              );
            })}
          </div>
          <ol aria-label="ধাপ" className="flex flex-wrap items-center gap-2 text-sm text-muted">
            {steps.map((s, i) => (
              <li key={s.n} className="flex items-center gap-2">
                <span
                  className={`flex h-[26px] w-[26px] items-center justify-center rounded-full text-[13px] font-bold ${
                    s.done ? "bg-navy text-surface" : "border-2 border-line text-muted"
                  }`}
                >
                  {s.n}
                </span>
                <span className={s.done ? "font-semibold text-ink" : ""}>{s.name}</span>
                {i < steps.length - 1 && <span aria-hidden="true">→</span>}
              </li>
            ))}
          </ol>
        </div>

        <div className="flex flex-col md:flex-row">
          {/* Categories */}
          <nav aria-label="বিভাগ" className="flex flex-col gap-1 border-line bg-bg p-3.5 md:w-[300px] md:shrink-0 md:border-r">
            {group.cats.map((ct, i) => {
              const on = i === c;
              const n = ct.children?.length ?? 0;
              return (
                <button
                  key={ct.id}
                  type="button"
                  aria-current={on ? "true" : undefined}
                  onClick={() => setC(i)}
                  className={`flex min-h-[58px] w-full items-center gap-3 rounded-[14px] border px-2.5 py-2 text-left transition ${
                    on ? "border-line bg-surface shadow-[0_4px_14px_rgba(11,27,51,.08)]" : "border-transparent hover:bg-surface/60"
                  }`}
                >
                  <span className={`flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[10px] ${tone(i)}`}>
                    <Icon name={iconFromRemix(ct.icon)} size={18} />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <strong className="text-[15px]">{label(ct)}</strong>
                    <span className="text-xs text-muted">{n ? `${bn(n)}টি ভাগ` : "সরাসরি প্রস্তুতি"}</span>
                  </span>
                  <span aria-hidden="true" className={`text-[22px] leading-none ${on ? "text-navy" : "text-transparent"}`}>
                    ›
                  </span>
                </button>
              );
            })}
          </nav>

          {/* Sub-tracks */}
          <div className="flex min-w-0 flex-1 flex-col gap-4.5 p-6">
            <div className="flex items-center gap-3.5">
              <span className={`flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-[14px] ${tone(c)}`}>
                <Icon name={iconFromRemix(cat.icon)} size={24} />
              </span>
              <span className="flex flex-col gap-0.5">
                <strong className="font-display text-2xl leading-tight">{label(cat)}</strong>
                {describe(cat) && <span className="text-sm text-muted">{describe(cat)}</span>}
              </span>
            </div>

            <div className="grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] content-start items-start gap-3">
              <SubCard
                name={`সব ${label(cat)}`}
                meta={kids.length ? "পুরো বিভাগের প্রশ্ন একসাথে" : "এই বিভাগের সব প্রশ্ন আর পরীক্ষা"}
                selected={pickedId === cat.id}
                pressed={pickedId === cat.id}
                dashed
                onPick={() => pick(pickedId === cat.id ? null : cat.id)}
              />
              {kids.map((k) => {
                const chips = descendants(k);
                const chipIds = chips.map((x) => x.id);
                return (
                  <SubCard
                    key={k.id}
                    name={label(k)}
                    meta={k.name_bn ? k.name : ""}
                    selected={inCard(k.id, chipIds)}
                    pressed={pickedId === k.id}
                    onPick={() => pick(pickedId === k.id ? null : k.id)}
                  >
                    {chips.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 px-3.5 pb-3.5">
                        {chips.map((ch) => {
                          const on = pickedId === ch.id;
                          return (
                            <button
                              key={ch.id}
                              type="button"
                              aria-pressed={on}
                              onClick={() => pick(on ? k.id : ch.id)}
                              className={`min-h-9 rounded-full border px-3 py-1.5 text-[13px] transition ${
                                on ? "border-navy bg-navy font-semibold text-surface" : "border-line bg-surface hover:border-navy"
                              }`}
                            >
                              {label(ch)}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </SubCard>
                );
              })}
            </div>
          </div>
        </div>

        {/* Selection */}
        <div className="flex flex-wrap items-center gap-3 border-t border-line bg-bg px-5 py-4">
          <span className="flex min-w-0 flex-[1_1_320px] flex-wrap items-center gap-1.5 text-[15px]">
            {picked ? (
              <>
                <span className="text-muted">নির্বাচিত:</span>
                <strong>{[groups.find((x) => x.cats.some((ct) => label(ct) === picked.path[0]))?.name, ...picked.path].filter(Boolean).join(" › ")}</strong>
              </>
            ) : (
              <span className="text-muted">এখনো কিছু বাছাই করেননি।</span>
            )}
          </span>
          {picked && (
            <button
              type="button"
              onClick={() => pick(null)}
              className="h-11 rounded-xl border border-line bg-surface px-4 font-semibold"
            >
              বাদ দিন
            </button>
          )}
          <Link
            href="/questions"
            className={`flex h-12 items-center gap-2 rounded-xl px-5 font-bold ${
              picked ? "bg-red text-white hover:text-white" : "border border-line bg-surface"
            }`}
          >
            {picked ? "এটা দিয়ে শুরু করুন" : "সব প্রশ্ন দেখুন"}
            <Icon name="arrow" size={18} stroke={2.4} />
          </Link>
        </div>
      </div>
    </section>
  );
}

function SubCard({
  name,
  meta,
  selected,
  pressed,
  dashed,
  onPick,
  children,
}: {
  name: string;
  meta: string;
  selected: boolean;
  pressed: boolean;
  dashed?: boolean;
  onPick: () => void;
  children?: React.ReactNode;
}) {
  return (
    <div
      className={`rounded-2xl border-2 transition ${dashed ? "border-dashed" : ""} ${
        selected ? "border-navy bg-navy-soft" : "border-line bg-surface hover:border-navy/40"
      }`}
    >
      <button
        type="button"
        aria-pressed={pressed}
        onClick={onPick}
        className="flex min-h-16 w-full items-center gap-2.5 px-3.5 py-3 text-left"
      >
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <strong className="text-[15px] leading-snug">{name}</strong>
          {meta && <span className="text-xs text-muted">{meta}</span>}
        </span>
        <span
          className={`flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full ${
            selected ? "bg-navy text-surface" : "border-2 border-line text-transparent"
          }`}
        >
          <Icon name="check" size={12} stroke={4} />
        </span>
      </button>
      {children}
    </div>
  );
}
