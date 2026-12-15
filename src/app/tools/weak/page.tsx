import type { Metadata } from "next";
import { WeakTopicsView } from "@/components/tools/WeakTopicsView";

export const metadata: Metadata = { title: "দুর্বল বিষয়", robots: { index: false } };

export default function Page() {
  return <WeakTopicsView />;
}
