import type { IconName } from "@/components/ui/Icon";
import type { Profile } from "@/data/profiles";

export type Section = {
  name: string;
  href: string;
  icon: IconName;
  desc: string;
  waysHead: string;
  /** [name, one line, where it goes] */
  ways: [string, string, string][];
  filters: string[];
  tail: string[]; // the end of the "যেমন:" breadcrumb
};

/** The five main sections shown in the header (mega menu) and the mobile menu. */
export function buildSections(p: Profile, trackCat: string): Section[] {
  const sub0 = p.subjects[0];
  return [
    {
      name: "প্রশ্ন ব্যাংক",
      href: "/questions",
      icon: "book",
      desc: "বিষয় আর টপিক ধরে সাজানো সব MCQ, প্রতিটার ব্যাখ্যাসহ।",
      waysHead: "যেভাবে পড়বেন",
      ways: [
        ["বিষয়ভিত্তিক", "যেমন " + p.subjects.slice(0, 2).map((x) => x[1]).join(", "), "/questions"],
        ["টপিকভিত্তিক", "কোন টপিক থেকে কত প্রশ্ন আসে, দেখে পড়ুন", "/syllabus"],
        ["লিখিত প্রশ্ন", "লিখিত পরীক্ষার প্রশ্ন আর উত্তর", "/questions?type=written"],
        ["ভাইভা", "বোর্ডে সাধারণত যা জিজ্ঞেস করে", "/questions?type=viva"],
      ],
      filters: ["বিষয়", "টপিক", "কঠিনতা", "পড়া / না পড়া"],
      tail: [sub0[1], sub0[2].split(",")[0].trim()],
    },
    {
      name: "বিগত প্রশ্ন",
      href: "/past-exams",
      icon: "file",
      desc: "আসল পরীক্ষার প্রশ্নপত্র, প্রতিষ্ঠান আর সাল ধরে সাজানো।",
      waysHead: "যেভাবে খুঁজবেন",
      ways: [
        ["প্রতিষ্ঠানভিত্তিক", "যেমন " + p.papers.slice(0, 2).map((x) => x[1]).join(", "), "/past-exams"],
        ["সালভিত্তিক", "নতুন থেকে পুরোনো", "/past-exams?tab=1"],
        ["পদভিত্তিক", "পদ ধরে সিলেবাস আর প্রশ্ন বিশ্লেষণ", "/syllabus"],
        ["পরীক্ষা হিসেবে দিন", "পুরো প্রশ্নপত্র সময় ধরে", "/past-exams"],
      ],
      filters: ["প্রতিষ্ঠান", "সাল"],
      tail: [p.papers[0][1], "২০২৪"],
    },
    {
      name: "মডেল টেস্ট",
      href: "/exams",
      icon: "clock",
      desc: "সময় ধরে পরীক্ষা দিন, শেষে রেজাল্ট আর ভুলের ব্যাখ্যা।",
      waysHead: "যে ধরনের টেস্ট দেবেন",
      ways: [
        ["পূর্ণাঙ্গ মডেল টেস্ট", "আসল পরীক্ষার মানবণ্টনে", "/exams"],
        ["বিষয়ভিত্তিক টেস্ট", "একটা বিষয় ধরে ছোট টেস্ট", "/exams?tab=1"],
        ["নিজে বানান", "বিষয় আর প্রশ্নসংখ্যা বেছে নিন", "/exams?tab=2"],
        ["পরীক্ষার রুটিন", "কোন সপ্তাহে কোন বিষয়-টপিকে মডেল টেস্ট", "/routine"],
      ],
      filters: ["বিষয়", "প্রশ্নসংখ্যা", "নেগেটিভ মার্কিং"],
      tail: ["পূর্ণাঙ্গ মডেল টেস্ট ১"],
    },
    {
      name: "লাইভ পরীক্ষা",
      href: "/live-exams",
      icon: "live",
      desc: "নির্দিষ্ট সময়ে সবাই একসাথে পরীক্ষা, শেষে মেধাতালিকা।",
      waysHead: "যেভাবে দেখবেন",
      ways: [
        ["আজকের পরীক্ষা", "এখন চলছে বা আজ শুরু হবে", "/live-exams"],
        ["আসন্ন পরীক্ষা", "রুটিন আর রিমাইন্ডার", "/live-exams?tab=1"],
        ["শেষ ও মেধাতালিকা", "আপনার র‍্যাঙ্ক আর সমাধান", "/live-exams?tab=2"],
        ["পরীক্ষার রুটিন", "প্রতিদিন কোন বিষয়ের কোন টপিক", "/routine"],
      ],
      filters: ["পরীক্ষা", "আজকের / আসন্ন / শেষ"],
      tail: ["আসন্ন পরীক্ষা"],
    },
    {
      name: "সার্কুলার",
      href: "/circulars",
      icon: "bell",
      desc: "নতুন নিয়োগ আর ভর্তির বিজ্ঞপ্তি, শেষ তারিখসহ।",
      waysHead: "যেভাবে দেখবেন",
      ways: [
        ["আমার ট্র্যাক", trackCat + " সংক্রান্ত সার্কুলার", "/circulars"],
        ["সব সার্কুলার", "সব বিভাগের একসাথে", "/circulars?tab=1"],
        ["আমার চাকরি", "ফলো করা পদ আর তাদের শেষ তারিখ", "/jobs"],
        ["আসন্ন পরীক্ষা", "কোন চাকরির পরীক্ষা কবে", "/jobs?tab=2"],
      ],
      filters: ["ধরন", "আবেদন চলছে"],
      tail: ["আবেদন চলছে"],
    },
  ];
}
