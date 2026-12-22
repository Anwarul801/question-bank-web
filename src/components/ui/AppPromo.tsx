import { Icon } from "@/components/ui/Icon";
import { SITE } from "@/lib/site";

const TEXT = {
  read: ["অ্যাপে পড়লে আরও সুবিধা", "যেখানে থেমেছেন সেখান থেকে পড়া, শুনে পড়া আর প্রতিদিনের রিমাইন্ডার, সব ফোনে।"],
  exam: ["পরীক্ষা অ্যাপে দেওয়াই ভালো", "ফোনে পুরো পর্দায় পরীক্ষা, আর নতুন পরীক্ষার নোটিফিকেশন।"],
  live: ["লাইভ পরীক্ষা অ্যাপে দিন", "শুরুর ৩০ মিনিট আগে নোটিফিকেশন পাবেন। একই অ্যাকাউন্টে লগইন করলে একই মেধাতালিকায় থাকবেন।"],
  result: ["পরের পরীক্ষাটা অ্যাপে দিন", "একই অ্যাকাউন্টে লগইন করলে আপনার অগ্রগতি অ্যাপেও পাবেন।"],
} as const;

/** "Use the app" card, shown on every study and exam page (never while a test is running). The web stays usable. */
export function AppPromo({ kind = "read", className = "" }: { kind?: keyof typeof TEXT; className?: string }) {
  const [title, text] = TEXT[kind];
  return (
    <aside aria-label="অ্যাপ" className={`flex flex-wrap items-center gap-x-4 gap-y-3 rounded-[20px] bg-deep p-4 text-white md:px-5 ${className}`}>
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10">
        <Icon name="download" size={20} />
      </span>
      <span className="flex min-w-0 flex-[1_1_220px] flex-col gap-0.5">
        <strong className="text-base">{title}</strong>
        <span className="text-[13.5px] leading-relaxed text-[#C9D8EA]">{text}</span>
      </span>
      <a
        href={SITE.playStore}
        target="_blank"
        rel="noopener"
        className="inline-flex h-11 shrink-0 items-center justify-center rounded-xl bg-red px-4.5 font-semibold text-white hover:text-white"
      >
        ফ্রি অ্যাপ নামান
      </a>
    </aside>
  );
}
