import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { QuestionCard } from "@/components/question/QuestionCard";
import { btn } from "@/components/ui/btn";
import { PublicHead } from "@/components/ui/Crumbs";
import { Html, Skeleton } from "@/components/ui/kit";
import { bn } from "@/lib/bn";
import { both, getSeoSubject, quizLd, short } from "@/lib/seo";
import { jsonLdText } from "@/lib/server-api";

type Props = PageProps<"/subjects/[subject]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { subject } = await params;
  const s = await getSeoSubject(subject);
  if (!s) return { title: "বিষয় পাওয়া যায়নি", robots: { index: false } };
  return {
    title: `${both(s)} MCQ প্রশ্ন ও উত্তর`,
    description: `${both(s)}: ${bn(s.topics.length)}টি টপিকে ${bn(s.mcq)}টি MCQ, সঠিক উত্তর আর বাংলা ব্যাখ্যাসহ। টপিক: ${s.topics.slice(0, 5).map(short).join(", ")}।`,
    alternates: { canonical: `/subjects/${s.slug}` },
  };
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<div className="container-x pt-8"><Skeleton rows={3} /></div>}>
      <Subject params={params} />
    </Suspense>
  );
}

async function Subject({ params }: { params: Props["params"] }) {
  const { subject } = await params;
  const s = await getSeoSubject(subject);
  if (!s) notFound();
  const path = `/subjects/${s.slug}`;
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdText(quizLd(both(s), s.questions)) }} />
      <PublicHead crumbs={[["সব বিষয়", "/subjects"], [short(s), path]]} path={path} title={`${both(s)} MCQ প্রশ্ন ও উত্তর`} sub={`${bn(s.topics.length)}টি টপিক, ${bn(s.mcq)}টি MCQ${s.written ? `, ${bn(s.written)}টি লিখিত প্রশ্ন` : ""}।`}>
        <Link href={`/questions?subject_id=${s.id}`} className={btn.navy}>
          সব প্রশ্ন পড়ুন
        </Link>
        <Link href={`/practice?subject_id=${s.id}&title=${encodeURIComponent(short(s))}`} className={btn.ghost}>
          টেস্ট দিন
        </Link>
      </PublicHead>
      <div className="container-x grid items-start gap-x-12 gap-y-9 pb-18 pt-9 lg:grid-cols-[300px_minmax(0,1fr)]">
        <section>
          <h2 className="border-b-2 border-print pb-1.5 text-xl font-bold">টপিক</h2>
          <ul>
            {s.topics.map((t) => (
              <li key={t.slug} className="border-b border-line">
                <Link href={`${path}/${t.slug}`} className="flex justify-between gap-3 py-2.5 leading-snug">
                  <span>{short(t)}</span>
                  <span className="shrink-0 text-sm text-muted">{bn(t.mcq)}টি</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <div className="flex min-w-0 flex-col gap-4">
          {s.description && <Html html={s.description} className="max-w-[75ch] leading-relaxed" />}
          <h2 className="text-xl font-bold">কয়েকটি নমুনা প্রশ্ন</h2>
          {s.questions.map((q, i) => (
            <QuestionCard key={q.id} q={q} no={i + 1} explain />
          ))}
        </div>
      </div>
    </>
  );
}
