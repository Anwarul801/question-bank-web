import type { Metadata } from "next";
import { JobsView } from "@/components/pages/JobsView";

export const metadata: Metadata = { title: "আমার চাকরি", robots: { index: false } };

export default function Page() {
  return <JobsView />;
}
