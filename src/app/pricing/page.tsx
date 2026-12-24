import type { Metadata } from "next";
import { PricingView } from "@/components/pages/PricingView";

export const metadata: Metadata = { alternates: { canonical: "/pricing" }, title: "প্রিমিয়াম প্ল্যান", description: "ABC Question Bank প্রিমিয়াম: বিজ্ঞাপন ছাড়া পড়া, অফলাইন ডাউনলোড আর বিস্তারিত রিপোর্ট।" };

export default function Page() {
  return <PricingView />;
}
