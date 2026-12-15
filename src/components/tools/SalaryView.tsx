"use client";

import { useState } from "react";
import { PageBody, PageHead } from "@/components/ui/kit";
import { bn } from "@/lib/bn";
import { ChoiceBox } from "./shared";

/**
 * Grade → starting basic pay: চাকরি (বেতন ও ভাতাদি) আদেশ, ২০২৬ (৯ম জাতীয় বেতন স্কেল, কার্যকর ১ জুলাই ২০২৬)
 * next to the 2015 scale. House rent and other allowances depend on the workplace, so the learner sets them.
 */
// grade: [2015 starting basic, 2026 starting basic]
const SCALE: Record<number, [number, number]> = {
  1: [78000, 156000], 2: [66000, 132000], 3: [56500, 113000], 4: [50000, 100000], 5: [43000, 86000],
  6: [35500, 71000], 7: [29000, 58000], 8: [23000, 46000], 9: [22000, 44000], 10: [16000, 32000],
  11: [12500, 25000], 12: [11300, 24300], 13: [11000, 24000], 14: [10200, 23500], 15: [9700, 22800],
  16: [9300, 21900], 17: [9000, 21400], 18: [8800, 21000], 19: [8500, 20500], 20: [8250, 20000],
};
const ORD = ["", "১ম", "২য়", "৩য়", "৪র্থ", "৫ম", "৬ষ্ঠ", "৭ম", "৮ম", "৯ম", "১০ম", "১১তম", "১২তম", "১৩তম", "১৪তম", "১৫তম", "১৬তম", "১৭তম", "১৮তম", "১৯তম", "২০তম"];
const RENTS = [35, 40, 45, 50, 55, 60, 65];
const GRADES = Array.from({ length: 20 }, (_, k) => k + 1);

/** Bangla grouping: 156000 → "১,৫৬,০০০" */
function tk(v: number) {
  const s = String(Math.round(v));
  const last3 = s.length > 3 ? s.slice(-3) : s;
  let rest = s.length > 3 ? s.slice(0, -3) : "";
  const parts: string[] = [];
  while (rest.length > 2) {
    parts.unshift(rest.slice(-2));
    rest = rest.slice(0, -2);
  }
  if (rest) parts.unshift(rest);
  return bn([...parts, last3].join(","));
}

const digits = (v: string) => v.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).replace(/\D/g, "").slice(0, 7);

export function SalaryView() {
  const [grade, setGrade] = useState(9);
  const [rentPct, setRentPct] = useState(50); // % of basic
  const [medical, setMedical] = useState("");
  const [other, setOther] = useState("");

  const [old, now] = SCALE[grade];
  const rise = Math.round(((now - old) * 100) / old);
  const rent = (now * rentPct) / 100;
  const med = parseInt(medical, 10) || 0;
  const oth = parseInt(other, 10) || 0;
  const gross = now + rent + med + oth;

  const row = (label: string, value: string, bold = false) => (
    <div className={`flex items-center justify-between gap-3 py-2.5 ${bold ? "" : "border-b border-line/70"}`}>
      <span className={bold ? "text-[16px] font-bold" : "text-[15px] text-muted"}>{label}</span>
      <span className={`font-bold tabular-nums ${bold ? "text-[22px] text-ok" : "text-[16px]"}`}>{value}</span>
    </div>
  );

  return (
    <>
      <PageHead icon="money" title="বেতন ক্যালকুলেটর" sub="গ্রেড অনুযায়ী ৯ম জাতীয় বেতন স্কেল ২০২৬-এর মূল বেতন, বাড়ি ভাড়া ও মোট বেতন।" />
      <PageBody>
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_420px]">
          <div className="flex min-w-0 flex-col gap-5">
            <div className="relative overflow-hidden rounded-[24px] bg-deep p-6 text-white md:p-7">
              <div aria-hidden="true" className="pointer-events-none absolute -right-14 -top-14 h-52 w-52 rounded-full bg-white/[0.06]" />
              <div className="relative flex flex-col gap-2">
                <span className="text-[14px] text-white/80">{ORD[grade]} গ্রেডের শুরুর মূল বেতন</span>
                <strong className="text-[40px] font-bold leading-tight tabular-nums md:text-[48px]">৳ {tk(now)}</strong>
                <div className="flex flex-wrap gap-2">
                  <span className="rounded-full bg-white/15 px-3 py-1 text-[13px] font-semibold">আগে ৳ {tk(old)}</span>
                  <span className="rounded-full bg-[#7FE0B5]/20 px-3 py-1 text-[13px] font-semibold text-[#7FE0B5]">+{bn(rise)}% বেড়েছে</span>
                </div>
                <span className="mt-1 text-[12.5px] text-white/65">৯ম জাতীয় বেতন স্কেল ২০২৬ · কার্যকর ১ জুলাই ২০২৬</span>
              </div>
            </div>

            <section className="flex flex-col gap-3 rounded-[20px] border border-line bg-surface p-5">
              <h2 className="text-lg font-bold">গ্রেড বেছে নিন</h2>
              <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
                {GRADES.map((g) => (
                  <ChoiceBox key={g} on={grade === g} onClick={() => setGrade(g)} className="h-11 px-1 text-[14px]">
                    {ORD[g]}
                  </ChoiceBox>
                ))}
              </div>
            </section>

            <section className="flex flex-col gap-4 rounded-[20px] border border-line bg-surface p-5">
              <h2 className="text-lg font-bold">মাসিক হিসাব (আনুমানিক)</h2>
              <div className="flex flex-col gap-2">
                <span className="text-sm font-bold text-muted">বাড়ি ভাড়া (মূল বেতনের %)</span>
                <div className="flex flex-wrap gap-2">
                  {RENTS.map((p) => (
                    <ChoiceBox key={p} on={rentPct === p} onClick={() => setRentPct(p)} className="h-10 w-16 text-[14px]">
                      {bn(p)}%
                    </ChoiceBox>
                  ))}
                </div>
                <span className="text-[13px] leading-relaxed text-muted">হার কর্মস্থল অনুযায়ী আলাদা (ঢাকা মহানগরে সবচেয়ে বেশি)। আপনার অফিসের হারটি বেছে নিন।</span>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {(
                  [
                    ["চিকিৎসা ভাতা", medical, setMedical],
                    ["অন্যান্য ভাতা", other, setOther],
                  ] as const
                ).map(([label, v, set]) => (
                  <label key={label} className="flex flex-col gap-1.5">
                    <span className="text-sm font-bold">{label}</span>
                    <div className="flex h-12 items-center rounded-xl border border-line bg-bg px-3.5 focus-within:border-navy">
                      <span className="mr-2 text-muted">৳</span>
                      <input inputMode="numeric" value={v} onChange={(e) => set(digits(e.target.value))} placeholder="০" className="w-full bg-transparent text-[15px] outline-none" />
                    </div>
                  </label>
                ))}
              </div>
              <div className="mt-1 flex flex-col rounded-2xl bg-bg px-4 py-1.5">
                {row("মূল বেতন", `৳ ${tk(now)}`)}
                {row(`বাড়ি ভাড়া (${bn(rentPct)}%)`, `৳ ${tk(rent)}`)}
                {med > 0 && row("চিকিৎসা ভাতা", `৳ ${tk(med)}`)}
                {oth > 0 && row("অন্যান্য ভাতা", `৳ ${tk(oth)}`)}
                {row("মোট (আনুমানিক)", `৳ ${tk(gross)}`, true)}
              </div>
            </section>
          </div>

          <aside className="flex flex-col gap-3 lg:sticky lg:top-24 lg:self-start">
            <section className="rounded-[20px] border border-line bg-surface p-5">
              <h2 className="mb-2 text-lg font-bold">সব গ্রেড এক নজরে</h2>
              <table className="w-full text-[14.5px]">
                <thead>
                  <tr className="text-[13px] text-muted">
                    <th className="py-2 text-left font-bold">গ্রেড</th>
                    <th className="py-2 text-right font-bold">২০১৫</th>
                    <th className="py-2 text-right font-bold">২০২৬</th>
                  </tr>
                </thead>
                <tbody>
                  {GRADES.map((g) => (
                    <tr
                      key={g}
                      onClick={() => setGrade(g)}
                      className={`cursor-pointer border-t border-line/70 transition hover:bg-bg ${g === grade ? "bg-navy-soft hover:bg-navy-soft" : ""}`}
                    >
                      <td className="rounded-l-lg px-2 py-2 font-semibold">{ORD[g]}</td>
                      <td className="py-2 text-right tabular-nums text-muted">{tk(SCALE[g][0])}</td>
                      <td className="rounded-r-lg px-2 py-2 text-right font-bold tabular-nums text-navy">{tk(SCALE[g][1])}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
            <p className="px-2 text-center text-[12.5px] leading-relaxed text-muted">
              তথ্যসূত্র: চাকরি (বেতন ও ভাতাদি) আদেশ, ২০২৬ (অর্থ বিভাগ, ১৯ সেপ্টেম্বর ২০২৬)। এগুলো শুরুর মূল বেতন; পে ফিক্সেশনে আসল বেতন আলাদা হতে পারে। নিশ্চিত হতে গেজেট দেখুন।
            </p>
          </aside>
        </div>
      </PageBody>
    </>
  );
}
