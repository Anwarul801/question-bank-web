import type { Metadata } from "next";
import { LoginView } from "@/components/pages/LoginView";

export const metadata: Metadata = { title: "লগইন", robots: { index: false } };

export default function Page() {
  return <LoginView />;
}
