import type { Metadata } from "next";
import { MistakesView } from "@/components/pages/MistakesView";

export const metadata: Metadata = { title: "আমার ভুলগুলো", robots: { index: false } };

export default function Page() {
  return <MistakesView />;
}
