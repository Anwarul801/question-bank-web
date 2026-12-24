import type { Metadata } from "next";
import { CircularsView } from "@/components/pages/CircularsView";

export const metadata: Metadata = { alternates: { canonical: "/circulars" },
  title: "চাকরির সার্কুলার",
  description: "সরকারি, ব্যাংক আর ভর্তির নতুন বিজ্ঞপ্তি, আবেদনের শেষ তারিখসহ। পদ ফলো করে রিমাইন্ডার পান।",
};

export default function Page() {
  return <CircularsView />;
}
