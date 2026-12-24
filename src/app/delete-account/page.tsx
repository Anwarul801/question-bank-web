import type { Metadata } from "next";
import { DeleteAccountView } from "@/components/pages/DeleteAccountView";

export const metadata: Metadata = { alternates: { canonical: "/delete-account" }, title: "অ্যাকাউন্ট ডিলিট", description: "ABC Question Bank অ্যাকাউন্ট আর তার সব তথ্য মুছে ফেলুন।" };

export default function Page() {
  return <DeleteAccountView />;
}
