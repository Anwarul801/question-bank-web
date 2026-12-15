import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PastPaper } from "@/components/pages/PastPaper";
import { Skeleton } from "@/components/ui/kit";
import { bn } from "@/lib/bn";
import { getPastExam } from "@/lib/server-api";

export async function generateMetadata({ params }: PageProps<"/past-exams/[id]">): Promise<Metadata> {
  const { id } = await params;
  const e = await getPastExam(id);
  if (!e) return { title: "প্রশ্নপত্র পাওয়া যায়নি" };
  return {
    title: `${e.title} — প্রশ্ন ও সমাধান`,
    description: `${e.institution?.name ?? ""} ${e.post?.name ?? ""} ${e.year ?? ""} পরীক্ষার প্রশ্নপত্র, সঠিক উত্তর আর ব্যাখ্যাসহ।`.trim(),
  };
}

export default function Page({ params }: PageProps<"/past-exams/[id]">) {
  return (
    <Suspense fallback={<div className="container-x pt-8"><Skeleton rows={3} /></div>}>
      <Paper params={params} />
    </Suspense>
  );
}

async function Paper({ params }: { params: PageProps<"/past-exams/[id]">["params"] }) {
  const { id } = await params;
  const e = await getPastExam(id);
  if (!e) notFound();
  const meta = [
    e.institution?.name,
    e.post?.name,
    e.year ? bn(e.year) : null,
    e.total_marks ? `${bn(e.total_marks)} নম্বর` : null,
    e.duration_minutes ? `${bn(e.duration_minutes)} মিনিট` : null,
    `${bn(e.questions.length)}টি প্রশ্ন`,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <>
      <section className="border-b border-line bg-surface">
        <div className="container-x flex flex-col gap-3 py-7">
          <nav aria-label="অবস্থান" className="flex flex-wrap items-center gap-1.5 text-sm text-muted">
            <Link href="/" className="text-muted">
              হোম
            </Link>
            <span aria-hidden="true">›</span>
            <Link href="/past-exams" className="text-muted">
              বিগত প্রশ্ন
            </Link>
            <span aria-hidden="true">›</span>
            <span className="font-semibold text-ink">{e.label || e.title}</span>
          </nav>
          <h1 className="text-[28px] font-bold leading-tight md:text-[34px]">{e.title}</h1>
          <p className="text-[15px] text-muted">{meta}</p>
          {e.pdf && (
            <a href={e.pdf} target="_blank" rel="noopener" className="self-start font-semibold text-navy underline">
              মূল প্রশ্নপত্র (PDF)
            </a>
          )}
        </div>
      </section>
      <div className="container-x max-w-[900px] pb-18 pt-7">
        <PastPaper exam={e} />
      </div>
    </>
  );
}
