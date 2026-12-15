import type { Metadata } from "next";
import { NotificationsView } from "@/components/pages/NotificationsView";

export const metadata: Metadata = { title: "নোটিফিকেশন", robots: { index: false } };

export default function Page() {
  return <NotificationsView />;
}
