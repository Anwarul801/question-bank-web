import type { Metadata } from "next";
import { BattleView } from "@/components/tools/BattleView";

export const metadata: Metadata = {
  title: "কুইজ ব্যাটল",
  description: "১০ রাউন্ডের দ্রুত কুইজ ব্যাটল: প্রতি প্রশ্নে ১৫ সেকেন্ড, দ্রুত সঠিক উত্তরে বেশি পয়েন্ট।",
  robots: { index: false },
};

export default function Page() {
  return <BattleView />;
}
