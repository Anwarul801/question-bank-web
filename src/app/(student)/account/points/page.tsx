import type { Metadata } from "next";
import { PointsView } from "@/components/pages/PointsView";

export const metadata: Metadata = { title: "পয়েন্ট ও রেফারেল", robots: { index: false } };

export default function Page() {
  return <PointsView />;
}
