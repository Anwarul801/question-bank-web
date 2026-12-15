import type { Metadata } from "next";
import { Suspense } from "react";
import { DiscussionView } from "@/components/tools/DiscussionView";
import { Skeleton } from "@/components/ui/kit";

export const metadata: Metadata = { title: "সমাধান ও আলোচনা", robots: { index: false } };

type Props = { params: Promise<{ id: string }> };

export default function Page({ params }: Props) {
  return (
    <Suspense
      fallback={
        <div className="container-x max-w-[900px] py-10">
          <Skeleton rows={3} />
        </div>
      }
    >
      <Discussion params={params} />
    </Suspense>
  );
}

async function Discussion({ params }: Props) {
  const { id } = await params;
  return <DiscussionView key={id} id={id} />;
}
