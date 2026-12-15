import type { Metadata } from "next";
import { SubmitQuestionsView } from "@/components/pages/SubmitQuestionsView";

export const metadata: Metadata = { title: "প্রশ্ন পাঠান", robots: { index: false } };

export default function Page() {
  return <SubmitQuestionsView />;
}
