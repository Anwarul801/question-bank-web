import type { Metadata } from "next";
import { Suspense } from "react";
import { FlashcardDeckView } from "@/components/tools/FlashcardDeckView";
import { Skeleton } from "@/components/ui/kit";

export const metadata: Metadata = { title: "ফ্ল্যাশকার্ড", robots: { index: false } };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export default function Page({ params, searchParams }: Props) {
  return (
    <Suspense
      fallback={
        <div className="container-x max-w-[760px] pb-18 pt-7">
          <Skeleton rows={2} />
        </div>
      }
    >
      <Deck params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Deck({ params, searchParams }: Props) {
  const { id } = await params;
  const { name } = await searchParams;
  return <FlashcardDeckView key={id} subjectId={Number(id)} name={(typeof name === "string" && name) || "ফ্ল্যাশকার্ড"} />;
}
