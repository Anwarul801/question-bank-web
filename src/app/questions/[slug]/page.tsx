import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { QuestionCard } from "@/components/question/QuestionCard";
import { Skeleton } from "@/components/ui/kit";
import { getQuestion, plain } from "@/lib/server-api";

export async function generateMetadata({ params }: PageProps<"/questions/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const q = await getQuestion(slug);
  if (!q) return { title: "প্রশ্ন পাওয়া যায়নি" };
  return {
    title: q.meta?.title || plain(q.text, 70),
    description: q.meta?.description || plain(q.explanation || q.answer || q.text),
    alternates: { canonical: `/questions/${q.slug ?? slug}` },
  };
}

export default function Page({ params }: PageProps<"/questions/[slug]">) {
  return (
    <div className="container-x max-w-[880px] pb-18 pt-8">
      <Suspense fallback={<Skeleton rows={1} />}>
        <Question params={params} />
      </Suspense>
    </div>
  );
}

async function Question({ params }: { params: PageProps<"/questions/[slug]">["params"] }) {
  const { slug } = await params;
  const q = await getQuestion(slug);
  if (!q) notFound();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "QAPage",
    mainEntity: {
      "@type": "Question",
      name: plain(q.text, 200),
      text: plain(q.text, 500),
      answerCount: 1,
      acceptedAnswer: {
        "@type": "Answer",
        text: plain(
          (q.options.find((o) => o.key === q.correct)?.text ?? "") + " " + (q.explanation || q.answer || ""),
          800,
        ),
      },
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <nav aria-label="অবস্থান" className="mb-4 flex flex-wrap items-center gap-1.5 text-sm text-muted">
        <Link href="/" className="text-muted">
          হোম
        </Link>
        <span aria-hidden="true">›</span>
        <Link href="/questions" className="text-muted">
          প্রশ্ন ব্যাংক
        </Link>
        {q.subject && (
          <>
            <span aria-hidden="true">›</span>
            <span>{q.subject.name}</span>
          </>
        )}
      </nav>
      <QuestionCard q={{ ...q, slug: undefined }} no={1} mode="read" />
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/questions" className="inline-flex h-11 items-center rounded-xl bg-navy px-4.5 font-semibold text-surface hover:text-surface">
          এই বিষয়ের আরও প্রশ্ন
        </Link>
        <Link href="/exams" className="inline-flex h-11 items-center rounded-xl border border-line bg-surface px-4.5 font-semibold">
          মডেল টেস্ট দিন
        </Link>
      </div>
    </>
  );
}
