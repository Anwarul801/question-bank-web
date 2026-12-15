import type { Metadata } from "next";
import { Suspense } from "react";
import { PaymentFromQuery, PaymentView } from "@/components/pages/PaymentView";
import { Skeleton } from "@/components/ui/kit";

export const metadata: Metadata = { title: "পেমেন্টের অবস্থা", robots: { index: false } };

type Params = Promise<{ invoice: string }>;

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
  const { invoice } = await params;
  // the gateway's default return path is /payment/result?invoice=…
  if (invoice === "result") return <PaymentFromQuery />;
  return <PaymentView invoice={decodeURIComponent(invoice)} />;
}
