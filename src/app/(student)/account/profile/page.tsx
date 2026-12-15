import type { Metadata } from "next";
import { ProfileView } from "@/components/pages/ProfileView";

export const metadata: Metadata = { title: "প্রোফাইল", robots: { index: false } };

export default function Page() {
  return <ProfileView />;
}
