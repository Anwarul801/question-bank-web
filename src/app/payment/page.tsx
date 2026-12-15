import type { Metadata } from "next";
import { Suspense } from "react";
import { PaymentFromQuery } from "@/components/pages/PaymentView";
import { Skeleton } from "@/components/ui/kit";

export const metadata: Metadata = { title: "পেমেন্টের অবস্থা", robots: { index: false } };

// The payment gateway sends the learner back here: /payment?invoice=INV-…&status=…
// (admin › payment settings › return URL = https://<site>/payment). /payment/result?invoice=… works too.
export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="container-x pt-8">
          <Skeleton rows={2} />
        </div>
      }
    >
      <PaymentFromQuery />
    </Suspense>
  );
}
