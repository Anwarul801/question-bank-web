import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { QuestionCard } from "@/components/question/QuestionCard";
import { AppPromo } from "@/components/ui/AppPromo";
import { btn } from "@/components/ui/btn";
import { PublicHead } from "@/components/ui/Crumbs";
import { Html, Skeleton } from "@/components/ui/kit";
import { bn } from "@/lib/bn";
import { both, getSeoTopic, quizLd, short } from "@/lib/seo";
import { jsonLdText } from "@/lib/server-api";

type Props = PageProps<"/subjects/[subject]/[topic]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await params;
  const d = await getSeoTopic(p.subject, p.topic);
  if (!d) return { title: "টপিক পাওয়া যায়নি", robots: { index: false } };
  return {
    title: `${both(d.topic)} MCQ প্রশ্ন ও উত্তর`,
    description: `${short(d.subject)} বিষয়ের ${both(d.topic)} থেকে ${bn(d.topic.mcq)}টি MCQ, সঠিক উত্তর আর ব্যাখ্যাসহ। ${d.topic.side === "admission" ? "ভর্তি" : "চাকরির"} পরীক্ষার প্রস্তুতির জন্য।`,
    alternates: { canonical: `/subjects/${d.subject.slug}/${d.topic.slug}` },
  };
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<div className="container-x pt-8"><Skeleton rows={3} /></div>}>
      <Topic params={params} />
    </Suspense>
  );
}

async function Topic({ params }: { params: Props["params"] }) {
  const p = await params;
  const d = await getSeoTopic(p.subject, p.topic);
  if (!d) notFound();
  const { subject: s, topic: t } = d;
  const path = `/subjects/${s.slug}/${t.slug}`;
  const q = `subject_id=${s.id}&topic_id=${t.id}`;
  const left = t.mcq - d.questions.length;
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdText(quizLd(both(t), d.questions)) }} />
      <PublicHead
        crumbs={[["সব বিষয়", "/subjects"], [short(s), `/subjects/${s.slug}`], [short(t), path]]}
        path={path}
        title={`${both(t)} MCQ প্রশ্ন ও উত্তর`}
        sub={`${t.side === "admission" ? "ভর্তি" : "চাকরির"} পরীক্ষার জন্য ${bn(t.mcq)}টি MCQ${t.written ? ` আর ${bn(t.written)}টি লিখিত প্রশ্ন` : ""}, ব্যাখ্যাসহ।`}
      >
        <Link href={`/questions?${q}`} className={btn.navy}>
          সব প্রশ্ন পড়ুন
        </Link>
        <Link href={`/practice?${q}&count=20&start=1&title=${encodeURIComponent(short(t))}`} className={btn.ghost}>
          ২০ প্রশ্নের টেস্ট
        </Link>
      </PublicHead>
      <div className="container-x grid items-start gap-x-12 gap-y-9 pb-18 pt-9 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="flex min-w-0 flex-col gap-4">
          {d.description && <Html html={d.description} className="max-w-[75ch] leading-relaxed" />}
          {d.questions.map((x, i) => (
            <QuestionCard key={x.id} q={x} no={i + 1} explain />
          ))}
          {left > 0 && (
            <Link href={`/questions?${q}`} className={`${btn.navy} self-start`}>
              বাকি {bn(left)}টি প্রশ্ন দেখুন
            </Link>
          )}
          <AppPromo />
        </div>
        {d.more.length > 0 && (
          <section>
            <h2 className="border-b-2 border-print pb-1.5 text-xl font-bold">{short(s)}: অন্য টপিক</h2>
            <ul>
              {d.more.map((m) => (
                <li key={m.slug} className="border-b border-line">
                  <Link href={`/subjects/${s.slug}/${m.slug}`} className="flex justify-between gap-3 py-2.5 leading-snug">
                    <span>{short(m)}</span>
                    <span className="shrink-0 text-sm text-muted">{bn(m.mcq)}টি</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}
