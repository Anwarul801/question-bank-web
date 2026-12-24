import { bn } from "@/lib/bn";
import type { CutOff } from "@/lib/types";

const n = (v: number) => bn(v.toLocaleString("en-IN"));

/** What it took to pass this exam. `score`: the learner's own likely mark, compared with it. */
export function CutOffBox({ cut, total, score }: { cut: CutOff | null | undefined; total?: number | null; score?: number | null }) {
  if (!cut) return null;
  const gap = score != null && cut.mark != null ? Math.round((score - cut.mark) * 100) / 100 : null;
  return (
    <section aria-label="কাট-অফ" className="flex flex-col gap-3 border-y-2 border-print py-4">
      <div className="flex flex-wrap items-end gap-x-9 gap-y-3">
        {cut.mark != null && (
          <p>
            <span className="block text-sm text-muted">কাট-অফ মার্ক</span>
            <strong className="font-display text-4xl leading-none text-print">{bn(cut.mark)}</strong>
            {total ? <span className="ml-1.5 text-muted">/ {bn(total)}</span> : null}
          </p>
        )}
        {cut.candidates ? (
          <p>
            <span className="block text-sm text-muted">পরীক্ষা দিয়েছেন</span>
            <strong className="font-display text-2xl">{n(cut.candidates)}</strong>
          </p>
        ) : null}
        {cut.passed ? (
          <p>
            <span className="block text-sm text-muted">টিকেছেন</span>
            <strong className="font-display text-2xl">{n(cut.passed)}</strong>
          </p>
        ) : null}
      </div>
      {gap !== null && (
        <p className={`font-semibold ${gap >= 0 ? "text-ok" : "text-brand"}`}>
          {gap >= 0 ? `আপনার সম্ভাব্য নম্বর কাট-অফের চেয়ে ${bn(gap)} বেশি।` : `কাট-অফ ছুঁতে আরও ${bn(-gap)} নম্বর লাগত।`}
        </p>
      )}
      {(cut.note || cut.source) && (
        <p className="text-sm text-muted">
          {cut.note}{" "}
          {cut.source && (
            <a href={cut.source} target="_blank" rel="noopener nofollow" className="font-semibold text-navy underline underline-offset-4">
              তথ্যের উৎস
            </a>
          )}
        </p>
      )}
    </section>
  );
}
