import type { Metadata } from "next";
import { PlannerView } from "@/components/tools/PlannerView";

export const metadata: Metadata = { alternates: { canonical: "/tools/planner" },
  title: "স্টাডি প্ল্যানার",
  description: "পরীক্ষার তারিখ দিন, বাকি দিন আর পড়ার অগ্রগতি দেখে প্রতিদিন কতগুলো প্রশ্ন পড়বেন জেনে নিন।",
};

export default function Page() {
  return <PlannerView />;
}
