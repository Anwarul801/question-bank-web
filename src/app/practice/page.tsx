import type { Metadata } from "next";
import { Suspense } from "react";
import { PracticeView } from "@/components/pages/PracticeView";
import { Skeleton } from "@/components/ui/kit";

export const metadata: Metadata = {
  title: "দ্রুত প্র্যাকটিস",
  description: "বিষয় বা টপিক বেছে এলোমেলো MCQ প্রশ্নে নিজেকে যাচাই করুন। প্রতিটি উত্তরের সাথে সাথে সঠিক উত্তর আর ব্যাখ্যা, শেষে স্কোর।",
  alternates: { canonical: "/practice" },
};

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="container-x pt-8">
          <Skeleton rows={2} />
        </div>
      }
    >
      <PracticeView />
    </Suspense>
  );
}
