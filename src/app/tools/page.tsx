import type { Metadata } from "next";
import { ToolsHubView } from "@/components/tools/ToolsHubView";

export const metadata: Metadata = { alternates: { canonical: "/tools" },
  title: "প্রস্তুতির টুলস",
  description: "স্টাডি প্ল্যানার, ফ্ল্যাশকার্ড, দুর্বল বিষয়, OMR প্র্যাকটিস, কুইজ ব্যাটল, টাইপিং টেস্ট, ছবি ও স্বাক্ষর রিসাইজ আর বেতন ক্যালকুলেটর এক জায়গায়।",
};

export default function Page() {
  return <ToolsHubView />;
}
