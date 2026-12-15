import type { Metadata } from "next";
import { SubmissionsView } from "@/components/pages/SubmissionsView";

export const metadata: Metadata = { title: "আমার পাঠানো প্রশ্ন", robots: { index: false } };

export default function Page() {
  return <SubmissionsView />;
}
