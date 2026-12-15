import type { Metadata } from "next";
import { BookmarksView } from "@/components/pages/BookmarksView";

export const metadata: Metadata = { title: "বুকমার্ক করা প্রশ্ন", robots: { index: false } };

export default function Page() {
  return <BookmarksView />;
}
