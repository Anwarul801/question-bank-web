import type { Metadata } from "next";
import { PastExamsView } from "@/components/pages/PastExamsView";

export const metadata: Metadata = { alternates: { canonical: "/past-exams" },
  title: "বিগত প্রশ্ন",
  description: "প্রতিষ্ঠান আর সাল ধরে সাজানো আসল পরীক্ষার প্রশ্নপত্র, সঠিক উত্তর আর ব্যাখ্যাসহ। চাইলে পরীক্ষা হিসেবে দিন।",
};

export default function Page() {
  return <PastExamsView />;
}
