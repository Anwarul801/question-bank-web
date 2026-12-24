import type { Metadata } from "next";
import { Suspense } from "react";
import { PrepView } from "@/components/pages/PrepView";
import { Skeleton } from "@/components/ui/kit";

export const metadata: Metadata = { alternates: { canonical: "/prep" },
  title: "পরীক্ষার প্রস্তুতি",
  description: "পদ ধরে বিগত প্রশ্ন, কোন টপিক কতবার এসেছে, মডেল টেস্ট আর পরীক্ষার দিন পর্যন্ত দিনভিত্তিক পড়ার রুটিন।",
};

export default function Page({ searchParams }: PageProps<"/prep">) {
  return (
    <Suspense fallback={<div className="container-x py-10"><Skeleton rows={4} /></div>}>
      <Prep searchParams={searchParams} />
    </Suspense>
  );
}

async function Prep({ searchParams }: { searchParams: PageProps<"/prep">["searchParams"] }) {
  const p = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || null;
  const [circular, track, post] = [one(p.circular), one(p.track), one(p.post)];
  return <PrepView key={`${circular}|${track}|${post}`} circular={circular} track={track} post={post} />;
}
