"use client";

import Link from "next/link";
import { PageBody, PageHead } from "@/components/ui/kit";
import { Icon, tone, type IconName } from "@/components/ui/Icon";
import { PlanCountdownCard } from "./PlanCountdownCard";

type Tool = { icon: IconName; title: string; sub: string; href: string; badge?: string };

const GROUPS: { title: string; sub: string; items: Tool[] }[] = [
  {
    title: "পড়ার পরিকল্পনা ও রিভিশন",
    sub: "কী পড়বেন, কতটুকু পড়বেন আর কোনটা আবার দেখবেন",
    items: [
      { icon: "target", title: "এই পরীক্ষার প্রস্তুতি", sub: "পদের বিগত প্রশ্ন দেখে দিনভিত্তিক রুটিন আর মডেল টেস্ট", href: "/prep", badge: "নতুন" },
      { icon: "calendar", title: "স্টাডি প্ল্যানার", sub: "পরীক্ষার তারিখ দিন, প্রতিদিন কতটুকু পড়বেন জেনে নিন", href: "/tools/planner" },
      { icon: "cards", title: "ফ্ল্যাশকার্ড", sub: "লিখিত উত্তরের মূল পয়েন্ট কার্ডে কার্ডে মুখস্থ করুন", href: "/tools/flashcards" },
      { icon: "chart", title: "দুর্বল বিষয়", sub: "কোন বিষয়ে ভুল বেশি, কোনটা আগে পড়বেন", href: "/tools/weak" },
      { icon: "target", title: "প্র্যাকটিস", sub: "বিষয় বা টপিক ধরে MCQ অনুশীলন", href: "/practice" },
      { icon: "layers", title: "সিলেবাস", sub: "পরীক্ষার পুরো সিলেবাস আর আপনার অগ্রগতি", href: "/syllabus" },
      { icon: "redo", title: "রিভিশন", sub: "ভুল প্রশ্ন ১, ৩, ৭ দিন পর আবার আসে", href: "/review" },
      { icon: "alert", title: "আমার ভুল", sub: "যেসব প্রশ্নে ভুল করেছেন সেগুলো এক জায়গায়", href: "/mistakes" },
      { icon: "bookmark", title: "বুকমার্ক", sub: "সেভ করা প্রশ্নগুলো", href: "/bookmarks" },
    ],
  },
  {
    title: "পরীক্ষার অনুশীলন",
    sub: "আসল পরীক্ষার চাপ আর গতি আগেই অভ্যাস করুন",
    items: [
      { icon: "omr", title: "OMR প্র্যাকটিস", sub: "আসল পরীক্ষার মতো বৃত্ত ভরাট, নেগেটিভসহ নম্বর", href: "/omr" },
      { icon: "bolt", title: "কুইজ ব্যাটল", sub: "১০ রাউন্ডের দ্রুত কুইজ, প্রতিপক্ষের সাথে", href: "/battle", badge: "নতুন" },
      { icon: "chat", title: "পরীক্ষার পর সমাধান", sub: "প্রশ্নপত্রের সব উত্তর, সম্ভাব্য নম্বর আর আলোচনা", href: "/discussion" },
      { icon: "keyboard", title: "টাইপিং টেস্ট", sub: "বাংলা ও ইংরেজি টাইপিং স্পিড (WPM) যাচাই", href: "/tools/typing" },
    ],
  },
  {
    title: "আবেদন ও চাকরি",
    sub: "আবেদনের কাজ আর বেতনের হিসাব",
    items: [
      { icon: "image", title: "ছবি রিসাইজ", sub: "টেলিটক আবেদনের মাপে ছবি (৩০০×৩০০, ১০০KB)", href: "/tools/photo" },
      { icon: "pen", title: "স্বাক্ষর রিসাইজ", sub: "টেলিটক আবেদনের মাপে স্বাক্ষর (৩০০×৮০, ৬০KB)", href: "/tools/photo?kind=signature" },
      { icon: "money", title: "বেতন ক্যালকুলেটর", sub: "গ্রেড অনুযায়ী ২০২৬ স্কেলের মূল বেতন ও ভাতা", href: "/salary" },
    ],
  },
];

export function ToolsHubView() {
  let n = 0;
  return (
    <>
      <PageHead icon="tool" title="টুলস" sub="পরিকল্পনা, মুখস্থ, দুর্বলতা খোঁজা আর আবেদনের কাজ এক জায়গায়।" />
      <PageBody>
        <PlanCountdownCard />
        {GROUPS.map((g) => (
          <section key={g.title} className="mt-2 flex flex-col gap-3.5">
            <div className="flex flex-col gap-0.5">
              <h2 className="text-xl font-bold">{g.title}</h2>
              <p className="text-[14px] text-muted">{g.sub}</p>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {g.items.map((t) => (
                <Link
                  key={t.href}
                  href={t.href}
                  className="group relative flex flex-col gap-3 rounded-xl border border-line bg-surface p-5 text-ink transition hover:-translate-y-0.5 hover:border-navy hover:text-ink hover:shadow-lg"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${tone(n++)}`}>
                      <Icon name={t.icon} size={24} />
                    </span>
                    {t.badge ? (
                      <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-[12px] font-bold text-brand">{t.badge}</span>
                    ) : (
                      <Icon name="arrow" size={18} className="mt-1 text-muted opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100" />
                    )}
                  </div>
                  <div className="flex flex-col gap-1">
                    <strong className="text-[16.5px]">{t.title}</strong>
                    <span className="text-[13.5px] leading-relaxed text-muted">{t.sub}</span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </PageBody>
    </>
  );
}
