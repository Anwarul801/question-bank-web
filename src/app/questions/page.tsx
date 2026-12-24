import type { Metadata } from "next";
import { QuestionBankView } from "@/components/pages/QuestionBankView";

export const metadata: Metadata = { alternates: { canonical: "/questions" },
  title: "প্রশ্ন ব্যাংক",
  description: "বিষয় আর টপিক ধরে সাজানো MCQ, লিখিত আর ভাইভা প্রশ্ন, বাংলায় ব্যাখ্যাসহ। কোন প্রশ্ন কোন পরীক্ষায় এসেছে তাও দেখুন।",
};

export default function Page() {
  return <QuestionBankView />;
}
