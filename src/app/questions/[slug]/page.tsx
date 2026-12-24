import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { QuestionCard } from "@/components/question/QuestionCard";
import { AppPromo } from "@/components/ui/AppPromo";
import { Skeleton } from "@/components/ui/kit";
import { Crumbs } from "@/components/ui/Crumbs";
import { quizLd } from "@/lib/seo";
import { decode, getQuestion, jsonLdText, plain } from "@/lib/server-api";

export async function generateMetadata({ params }: PageProps<"/questions/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const q = /^\d+$/.test(slug) ? null : await getQuestion(slug);
  if (!q) return { title: "প্রশ্ন পাওয়া যায়নি" };
  return {
    title: q.meta?.title ? decode(q.meta.title) : plain(q.text, 70),
    description: q.meta?.description ? decode(q.meta.description) : plain(q.explanation || q.answer || q.text),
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
  // Bare ids (/questions/1, /questions/2 …) are not served: they would let a script walk through the whole bank.
  const q = /^\d+$/.test(slug) ? null : await getQuestion(slug);
  if (!q) notFound();

  const jsonLd = quizLd(q.topic?.name ?? q.subject?.name ?? "MCQ", [q]);
  const name = plain(q.text, 60);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdText(jsonLd) }} />
      <Crumbs className="mb-4" path={`/questions/${q.slug ?? slug}`} items={[["সব বিষয়", "/subjects"], [name, ""]]} />
      <QuestionCard q={{ ...q, slug: undefined }} no={1} mode="read" main />
      <AppPromo className="mt-6" />
      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          href={q.subject ? `/questions?subject_id=${q.subject.id}${q.topic ? `&topic_id=${q.topic.id}` : ""}${q.type !== "mcq" ? `&type=${q.type}` : ""}` : "/questions"}
          className="inline-flex h-11 items-center rounded-xl bg-navy px-4.5 font-semibold text-surface hover:text-surface"
        >
          এই বিষয়ের আরও প্রশ্ন
        </Link>
        <Link href="/exams" className="inline-flex h-11 items-center rounded-xl border border-line bg-surface px-4.5 font-semibold">
          মডেল টেস্ট দিন
        </Link>
      </div>
    </>
  );
}
