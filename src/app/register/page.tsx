import type { Metadata } from "next";
import { RegisterView } from "@/components/pages/RegisterView";

export const metadata: Metadata = { alternates: { canonical: "/register" }, title: "ফ্রি অ্যাকাউন্ট খুলুন", description: "ABC Question Bank এ ফ্রি অ্যাকাউন্ট খুলে প্রস্তুতি শুরু করুন।" };

export default function Page() {
  return <RegisterView />;
}
