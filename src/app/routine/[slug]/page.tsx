import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { Suspense } from "react";
import { RoutineView } from "@/components/pages/RoutineView";
import { Skeleton } from "@/components/ui/kit";
import { signedGet } from "@/lib/server-api";
import type { ExamPlan } from "@/lib/types";

type Props = PageProps<"/routine/[slug]">;

async function getPlan(slug: string) {
  "use cache";
  cacheTag("exam-plans");
  const p = await signedGet<ExamPlan>(`exam-plans/${encodeURIComponent(slug)}`);
  if (p) cacheLife("hours");
  else cacheLife("minutes");
  return p;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = await getPlan(slug);
  const subjects = (p?.subjects ?? []).slice(0, 6).map((s) => s.name_bn || s.name).join(", ");
  return {
    alternates: { canonical: `/routine/${encodeURIComponent(slug)}` },
    title: p ? `${p.name}: পরীক্ষার রুটিন` : "পরীক্ষার রুটিন",
    description: p
      ? `${p.name}${p.track ? ` (${p.track.name_bn || p.track.name})` : ""}: প্রতিদিনের বিষয়ভিত্তিক পরীক্ষা আর সাপ্তাহিক মডেল টেস্টের টপিকসহ রুটিন।${subjects ? ` বিষয়: ${subjects}।` : ""}`
      : "কোন দিন কোন বিষয়ের কোন টপিক থেকে পরীক্ষা, আগে থেকেই দেখে প্রস্তুতি নিন।",
  };
}

export default function Page({ params }: Props) {
  return (
    <Suspense
      fallback={
        <div className="container-x pt-8">
          <Skeleton rows={3} />
        </div>
      }
    >
      <Routine params={params} />
    </Suspense>
  );
}

async function Routine({ params }: { params: Props["params"] }) {
  const { slug } = await params;
  return <RoutineView slug={slug} />;
}
