import type { Metadata } from "next";
import { Suspense } from "react";
import { ExamRun } from "@/components/pages/ExamRun";
import { Skeleton } from "@/components/ui/kit";

export const metadata: Metadata = { title: "পরীক্ষা", robots: { index: false } };

export default function Page({ params }: PageProps<"/exams/[id]">) {
  return (
    <div className="container-x max-w-[900px] pb-18 pt-7">
      <Suspense fallback={<Skeleton rows={2} />}>
        <Run params={params} />
      </Suspense>
    </div>
  );
}

async function Run({ params }: { params: PageProps<"/exams/[id]">["params"] }) {
  const { id } = await params;
  return <ExamRun id={id} />;
}
