import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CutOffBox } from "@/components/exam/CutOff";
import { PastPaper } from "@/components/pages/PastPaper";
import { Crumbs } from "@/components/ui/Crumbs";
import { btn } from "@/components/ui/btn";
import { Skeleton } from "@/components/ui/kit";
import { bn } from "@/lib/bn";
import { getPastExam } from "@/lib/server-api";

export async function generateMetadata({ params }: PageProps<"/past-exams/[id]">): Promise<Metadata> {
  const { id } = await params;
  const e = await getPastExam(id);
  if (!e) return { title: "প্রশ্নপত্র পাওয়া যায়নি" };
  return {
    title: `${e.title}: প্রশ্ন ও সমাধান`,
    alternates: { canonical: `/past-exams/${e.slug || e.id}` },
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
    `${bn(e.questions_total)}টি প্রশ্ন`,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <>
      <section className="border-b border-line bg-surface">
        <div className="container-x flex flex-col gap-3 py-7">
          <Crumbs path={`/past-exams/${e.slug || e.id}`} items={[["বিগত প্রশ্ন", "/past-exams"], [e.label || e.title, ""]]} />
          <div className="flex gap-4">
            <span aria-hidden="true" className="timing-y w-3 shrink-0 self-stretch" />
            <div className="flex min-w-0 flex-col gap-1">
              <h1 className="text-[28px] font-bold leading-tight md:text-[34px]">{e.title}</h1>
              <p className="text-[15px] text-muted">{meta}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            {(e.type_counts?.mcq ?? 0) > 0 && (
              <Link href={`/discussion/${e.id}`} className={btn.navy}>
                নিজের নম্বর হিসাব করুন
              </Link>
            )}
            {e.pdf && (
              <a href={e.pdf} target="_blank" rel="noopener" className="font-semibold text-navy underline underline-offset-4">
                মূল প্রশ্নপত্র (PDF)
              </a>
            )}
          </div>
          <CutOffBox cut={e.cut_off} total={e.total_marks} />
        </div>
      </section>
      <div className="container-x max-w-[1100px] pb-18 pt-7">
        <PastPaper exam={e} />
      </div>
    </>
  );
}
