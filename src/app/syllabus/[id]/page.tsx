import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SyllabusView } from "@/components/pages/SyllabusView";
import { Skeleton } from "@/components/ui/kit";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? null;

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const title = one((await searchParams).title);
  const { id } = await params;
  return {
    alternates: { canonical: `/syllabus/${encodeURIComponent(id)}` },
    title: title ? `${title}: সিলেবাস ও প্রশ্ন বিশ্লেষণ` : "সিলেবাস ও প্রশ্ন বিশ্লেষণ",
    description: "কোন বিষয়-টপিক-সাবটপিক থেকে বিগত পরীক্ষায় কত প্রশ্ন এসেছে, কোনটা কতটা গুরুত্বপূর্ণ, আর সেখান থেকেই পড়া ও টেস্ট।",
  };
}

export default function Page({ params, searchParams }: Props) {
  return (
    <Suspense
      fallback={
        <div className="container-x pt-8">
          <Skeleton rows={3} />
        </div>
      }
    >
      <Syllabus params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Syllabus({ params, searchParams }: Props) {
  const { id } = await params;
  if (id !== "all" && !/^\d+$/.test(id)) notFound();
  const sp = await searchParams;
  return <SyllabusView id={id} post={one(sp.post)} title={one(sp.title)} />;
}
