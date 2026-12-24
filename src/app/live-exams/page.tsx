import type { Metadata } from "next";
import { LiveExamsView } from "@/components/pages/LiveExamsView";

export const metadata: Metadata = { alternates: { canonical: "/live-exams" },
  title: "লাইভ পরীক্ষা",
  description: "নির্দিষ্ট সময়ে সবার সাথে লাইভ পরীক্ষা, শেষে মেধাতালিকা। আজকের, আসন্ন আর শেষ হওয়া পরীক্ষা।",
};

export default function Page() {
  return <LiveExamsView />;
}
