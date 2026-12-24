import type { Metadata } from "next";
import { Suspense } from "react";
import { OmrView, type OmrFilters } from "@/components/tools/OmrView";
import { Skeleton } from "@/components/ui/kit";

export const metadata: Metadata = { alternates: { canonical: "/omr" },
  title: "OMR প্র্যাকটিস",
  description: "আসল পরীক্ষার মতো OMR শিটে বৃত্ত ভরাট করে MCQ অনুশীলন। ২৫ থেকে ১০০ প্রশ্ন, সময় ধরে, শেষে নেগেটিভ মার্কিংসহ নম্বর।",
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default function Page({ searchParams }: Props) {
  return (
    <Suspense
      fallback={
        <div className="container-x pt-8">
          <Skeleton rows={2} />
        </div>
      }
    >
      <Omr searchParams={searchParams} />
    </Suspense>
  );
}

const KEYS = ["subject_id", "topic_id", "sub_topic_id", "track_id", "title"] as const;

async function Omr({ searchParams }: Props) {
  const sp = await searchParams;
  const filters: OmrFilters = {};
  for (const k of KEYS) {
    const v = sp[k];
    if (typeof v === "string" && v) filters[k] = v;
  }
  return <OmrView filters={filters} />;
}
