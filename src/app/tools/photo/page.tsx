import type { Metadata } from "next";
import { Suspense } from "react";
import { PhotoResizerView } from "@/components/tools/PhotoResizerView";
import { Skeleton } from "@/components/ui/kit";

export const metadata: Metadata = { alternates: { canonical: "/tools/photo" },
  title: "টেলিটক আবেদনের ছবি ও স্বাক্ষর রিসাইজ",
  description: "সরকারি চাকরির টেলিটক আবেদনের মাপে ছবি (৩০০×৩০০, ১০০KB) ও স্বাক্ষর (৩০০×৮০, ৬০KB) বানান। ছবি আপনার ব্রাউজারেই তৈরি হয়, কোথাও আপলোড হয় না।",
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
      <Resizer searchParams={searchParams} />
    </Suspense>
  );
}

async function Resizer({ searchParams }: Props) {
  const { kind } = await searchParams;
  const k = kind === "signature" ? "signature" : "photo";
  return <PhotoResizerView key={k} kind={k} />;
}
