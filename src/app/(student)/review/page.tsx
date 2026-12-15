import type { Metadata } from "next";
import { ReviewView } from "@/components/pages/ReviewView";

export const metadata: Metadata = { title: "আজকের রিভিউ", robots: { index: false } };

export default function Page() {
  return <ReviewView />;
}
