import type { Metadata } from "next";
import { AccountView } from "@/components/pages/AccountView";

export const metadata: Metadata = { title: "অ্যাকাউন্ট", robots: { index: false } };

export default function Page() {
  return <AccountView />;
}
