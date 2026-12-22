import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ApplyChecklist, CircularFollow } from "@/components/account/CircularExtras";
import { fmtDate } from "@/components/exam/ExamCardView";
import { btn } from "@/components/ui/btn";
import { Html, Skeleton } from "@/components/ui/kit";
import { bn } from "@/lib/bn";
import { getCircular, plain } from "@/lib/server-api";

export async function generateMetadata({ params }: PageProps<"/circulars/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const c = await getCircular(slug);
  if (!c) return { title: "সার্কুলার পাওয়া যায়নি" };
  return { title: c.title, description: plain(c.description) || `${c.institution ?? ""} নিয়োগ বিজ্ঞপ্তি, আবেদনের শেষ তারিখ ${fmtDate(c.apply_end, false)}।` };
}

export default function Page({ params }: PageProps<"/circulars/[slug]">) {
  return (
    <div className="container-x max-w-[900px] pb-18 pt-8">
      <Suspense fallback={<Skeleton rows={2} />}>
        <Body params={params} />
      </Suspense>
    </div>
  );
}

async function Body({ params }: { params: PageProps<"/circulars/[slug]">["params"] }) {
  const { slug } = await params;
  const c = await getCircular(slug);
  if (!c) notFound();
  const facts: [string, string | null][] = [
    ["প্রতিষ্ঠান", c.institution],
    ["পদ", c.post?.name ?? null],
    ["মোট পদ", c.total_posts ? bn(c.total_posts) : null],
    ["বিজ্ঞপ্তি নম্বর", c.circular_no],
    ["আবেদন শুরু", fmtDate(c.apply_start)],
    ["আবেদনের শেষ", fmtDate(c.apply_end)],
    ["প্রবেশপত্র", fmtDate(c.admit_card_at)],
    ["পরীক্ষা", fmtDate(c.exam_at)],
    ["ফলাফল", fmtDate(c.result_at)],
  ];
  return (
    <article className="flex flex-col gap-5">
      <nav aria-label="অবস্থান" className="flex flex-wrap items-center gap-1.5 text-sm text-muted">
        <Link href="/" className="text-muted">হোম</Link>
        <span aria-hidden="true">›</span>
        <Link href="/circulars" className="text-muted">চাকরির সার্কুলার</Link>
      </nav>
      <h1 className="text-[28px] font-bold leading-tight md:text-[34px]">{c.title}</h1>
      <dl className="grid grid-cols-1 gap-2 rounded-[20px] border border-line bg-surface p-5 sm:grid-cols-2">
        {facts.filter(([, v]) => v).map(([k, v]) => (
          <div key={k} className="flex flex-col">
            <dt className="text-[13px] text-muted">{k}</dt>
            <dd className="font-semibold">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-wrap gap-2">
        {c.apply_url && <a href={c.apply_url} target="_blank" rel="noopener nofollow" className={btn.primary}>অনলাইনে আবেদন</a>}
        {c.pdf && <a href={c.pdf} target="_blank" rel="noopener" className={btn.ghost}>মূল বিজ্ঞপ্তি (PDF)</a>}
        {c.source_url && <a href={c.source_url} target="_blank" rel="noopener nofollow" className={btn.ghost}>অফিসিয়াল উৎস ↗</a>}
        <Link href="/questions" className={btn.navy}>প্রস্তুতি নিন</Link>
      </div>
      <p className="text-[13px] leading-relaxed text-muted">ABC Question Bank কোনো সরকারি প্রতিষ্ঠান নয়। আবেদনের আগে মূল বিজ্ঞপ্তির সাথে তথ্য মিলিয়ে নিন।</p>
      <CircularFollow slug={c.slug} followers={c.followers ?? 0} />
      {c.eligibility_note && <p className="rounded-xl bg-amber-soft px-4 py-3 text-[15px]">{c.eligibility_note}</p>}
      {c.description && (
        <div className="rounded-[20px] border border-line bg-surface p-5 md:p-7">
          <Html html={c.description} className="leading-loose" />
        </div>
      )}
      <ApplyChecklist slug={c.slug} />
    </article>
  );
}
