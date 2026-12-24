import type { Metadata } from "next";
import { SyllabusHomeView } from "@/components/pages/SyllabusHomeView";

export const metadata: Metadata = { alternates: { canonical: "/syllabus" },
  title: "সিলেবাস ও প্রশ্ন বিশ্লেষণ",
  description: "বিগত প্রশ্নপত্র থেকে হিসাব: কোন বিষয়-টপিক থেকে কত শতাংশ প্রশ্ন আসে, কোনটা খুব গুরুত্বপূর্ণ, অফিসিয়াল সিলেবাস ও নম্বর বণ্টন।",
};

export default function Page() {
  return <SyllabusHomeView />;
}
