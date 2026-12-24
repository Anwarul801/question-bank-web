import type { Metadata } from "next";
import { DiscussionListView } from "@/components/tools/DiscussionListView";

export const metadata: Metadata = { alternates: { canonical: "/discussion" },
  title: "পরীক্ষার পর সমাধান ও আলোচনা",
  description: "পরীক্ষা দিয়ে এসেছেন? প্রশ্নপত্রের সব উত্তর ও ব্যাখ্যা দেখুন, নিজের দাগানো উত্তর বসিয়ে সম্ভাব্য নম্বর জানুন আর টেলিগ্রাম গ্রুপে আলোচনা করুন।",
};

export default function Page() {
  return <DiscussionListView />;
}
