import Link from "next/link";
import { btn } from "@/components/ui/btn";
import { bn } from "@/lib/bn";
import type { ExamCard } from "@/lib/types";

const KIND: Record<string, string> = { model_test: "পূর্ণাঙ্গ মডেল টেস্ট", practice: "বিষয়ভিত্তিক টেস্ট", live: "লাইভ পরীক্ষা" };

export function examMeta(e: ExamCard) {
  return [
    `${bn(e.questions_count)}টি প্রশ্ন`,
    `${bn(e.total_marks)} নম্বর`,
    `${bn(e.duration_minutes)} মিনিট`,
    e.negative_mark ? `নেগেটিভ ${bn(e.negative_mark)}` : "নেগেটিভ নেই",
  ].join(" · ");
}

export const fmtDate = (iso: string | null | undefined, withTime = true) =>
  iso
    ? new Date(iso).toLocaleString("bn-BD", {
        day: "numeric",
        month: "long",
        ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
        timeZone: "Asia/Dhaka",
      })
    : "";

export function ExamCardView({ e, cta = "শুরু করুন" }: { e: ExamCard; cta?: string }) {
  return (
    <div className="flex flex-col gap-3 rounded-[20px] border border-line bg-surface p-5">
      <div className="flex flex-wrap gap-1.5 text-xs font-semibold">
        <span className="rounded-md bg-navy-soft px-2 py-0.5 text-navy">{KIND[e.mode] ?? e.mode}</span>
        {e.access === "premium" && <span className="rounded-md bg-amber-soft px-2 py-0.5 text-amber">প্রিমিয়াম</span>}
        {e.track && <span className="rounded-md bg-bg px-2 py-0.5 text-muted">{e.track.name}</span>}
      </div>
      <h3 className="text-[17px] font-bold leading-snug">{e.title}</h3>
      <span className="text-[13px] text-muted">{examMeta(e)}</span>
      {e.me?.last_attempt && <span className="text-[13px] font-semibold text-ok">আগের স্কোর: {bn(e.me.last_attempt.score)}</span>}
      <Link href={`/exams/${e.id}`} className={`${btn.primary} mt-auto self-start`}>
        {cta}
      </Link>
    </div>
  );
}
