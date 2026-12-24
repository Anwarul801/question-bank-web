import type { Metadata } from "next";
import { SalaryView } from "@/components/tools/SalaryView";

export const metadata: Metadata = { alternates: { canonical: "/salary" },
  title: "বেতন ক্যালকুলেটর: ৯ম জাতীয় বেতন স্কেল ২০২৬",
  description: "গ্রেড অনুযায়ী ৯ম জাতীয় বেতন স্কেল ২০২৬-এর শুরুর মূল বেতন, ২০১৫ স্কেলের সাথে তুলনা, বাড়ি ভাড়া ও অন্যান্য ভাতাসহ মোট মাসিক বেতনের হিসাব।",
};

export default function Page() {
  return <SalaryView />;
}
