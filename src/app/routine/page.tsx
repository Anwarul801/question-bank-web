import type { Metadata } from "next";
import { RoutineView } from "@/components/pages/RoutineView";

export const metadata: Metadata = {
  alternates: { canonical: "/routine" },
  title: "পরীক্ষার রুটিন",
  description: "প্রতিদিনের বিষয়ভিত্তিক পরীক্ষা আর সাপ্তাহিক মডেল টেস্টের রুটিন: কোন দিন কোন বিষয়ের কোন টপিক থেকে কয়টি প্রশ্ন, আগে থেকেই দেখে প্রস্তুতি নিন।",
};

export default function Page() {
  return <RoutineView />;
}
