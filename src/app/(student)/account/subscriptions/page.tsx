import type { Metadata } from "next";
import { SubscriptionsView } from "@/components/pages/SubscriptionsView";

export const metadata: Metadata = { title: "প্যাকেজ ও পেমেন্ট", robots: { index: false } };

export default function Page() {
  return <SubscriptionsView />;
}
