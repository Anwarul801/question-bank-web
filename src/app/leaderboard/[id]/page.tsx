import type { Metadata } from "next";
import { Suspense } from "react";
import { LeaderboardView } from "@/components/pages/LeaderboardView";
import { Skeleton } from "@/components/ui/kit";

export const metadata: Metadata = { title: "মেধাতালিকা", robots: { index: false } };

type Params = Promise<{ id: string }>;

export default function Page({ params }: { params: Params }) {
  return (
    <Suspense
      fallback={
        <div className="container-x pt-8">
          <Skeleton rows={3} />
        </div>
      }
    >
      <Body params={params} />
    </Suspense>
  );
}

async function Body({ params }: { params: Params }) {
  const { id } = await params;
  return <LeaderboardView id={decodeURIComponent(id)} />;
}
