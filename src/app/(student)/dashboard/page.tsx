import type { Metadata } from "next";
import { DashboardView } from "@/components/pages/DashboardView";

export const metadata: Metadata = { title: "আমার ড্যাশবোর্ড", robots: { index: false } };

export default function Page() {
  return <DashboardView />;
}
