import type { Metadata } from "next";
import { AttemptsView } from "@/components/pages/AttemptsView";

export const metadata: Metadata = { title: "আমার পরীক্ষা ও ফলাফল", robots: { index: false } };

export default function Page() {
  return <AttemptsView />;
}
