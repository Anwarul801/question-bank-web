import type { Metadata } from "next";
import { TypingTestView } from "@/components/tools/TypingTestView";

export const metadata: Metadata = { alternates: { canonical: "/tools/typing" },
  title: "বাংলা ও ইংরেজি টাইপিং টেস্ট",
  description: "এক মিনিটে বাংলা (ইউনিকোড) ও ইংরেজি টাইপিং স্পিড (WPM) আর নির্ভুলতা যাচাই করুন। অফিস সহায়ক ও কম্পিউটার অপারেটর পরীক্ষার প্রস্তুতি।",
};

export default function Page() {
  return <TypingTestView />;
}
