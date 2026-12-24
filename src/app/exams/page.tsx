import type { Metadata } from "next";
import { ModelTestsView } from "@/components/pages/ModelTestsView";

export const metadata: Metadata = { alternates: { canonical: "/exams" },
  title: "মডেল টেস্ট",
  description: "আসল পরীক্ষার মানবণ্টনে পূর্ণাঙ্গ ও বিষয়ভিত্তিক মডেল টেস্ট, নেগেটিভ মার্কিংসহ। নিজের মতো টেস্টও বানাতে পারবেন।",
};

export default function Page() {
  return <ModelTestsView />;
}
