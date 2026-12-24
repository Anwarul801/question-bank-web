import type { Metadata } from "next";
import { FlashcardsView } from "@/components/tools/FlashcardsView";

export const metadata: Metadata = { alternates: { canonical: "/tools/flashcards" },
  title: "ফ্ল্যাশকার্ড",
  description: "লিখিত ও মৌখিক প্রশ্নের মূল পয়েন্ট কার্ডে কার্ডে মুখস্থ করুন। যা জানেন তা পরে আসবে, যা জানেন না তা একটু পরেই আবার।",
};

export default function Page() {
  return <FlashcardsView />;
}
