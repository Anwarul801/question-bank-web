import Link from "next/link";
import { Icon } from "@/components/ui/Icon";

const GRID = [1, 1, 1, 2, 1, 1, 0, 1, 1, 1, 1, 2, 0, 0, 0, 0, 0, 0, 0, 0];
const WAVE = [14, 28, 20, 36, 16, 30, 22, 40, 18, 26, 12, 24];

function Card({ title, text, art, className = "" }: { title: string; text: string; art: React.ReactNode; className?: string }) {
  return (
    <div className={`flex min-w-0 flex-[1_1_300px] flex-col gap-3.5 rounded-3xl border border-line bg-surface p-7 ${className}`}>
      <div aria-hidden="true">{art}</div>
      <h3 className="text-[22px] font-bold">{title}</h3>
      <p className="text-[15px] leading-relaxed text-muted">{text}</p>
    </div>
  );
}

export function FeatureBento() {
  return (
    <section className="container-x pt-26">
      <div className="mb-9 flex flex-col items-center gap-2.5 text-center">
        <span className="rounded-full bg-navy-soft px-3.5 py-1 text-[13px] font-bold text-navy">সব এক জায়গায়</span>
        <h2 className="text-3xl font-bold leading-tight md:text-[40px]">
          PDF জমানো বাদ দিন,
          <br />
          গুছিয়ে অনুশীলন শুরু করুন
        </h2>
      </div>

      <div className="flex flex-wrap gap-4">
        {/* Model & live tests */}
        <div className="flex min-w-0 flex-[2_1_620px] flex-wrap items-center gap-7 overflow-hidden rounded-3xl bg-deep p-8 text-white">
          <div className="flex min-w-0 flex-[1_1_260px] flex-col gap-2.5">
            <h3 className="text-[28px] font-bold">মডেল ও লাইভ টেস্ট</h3>
            <p className="text-base leading-relaxed text-[#C9D8EA]">
              টাইমার, নেগেটিভ মার্কিং আর মেরিট লিস্ট। আসল পরীক্ষার হলের মতো চাপ নিয়ে অনুশীলন।
            </p>
            <Link href="/exams" className="mt-1.5 flex items-center gap-1.5 self-start font-bold text-white hover:text-white">
              মডেল টেস্ট দিন
              <Icon name="arrow" size={16} stroke={2.4} />
            </Link>
          </div>
          <div aria-hidden="true" className="flex min-w-0 flex-[1_1_280px] flex-col gap-3 rounded-[18px] bg-white p-4.5 text-[#0B1B33]">
            <div className="flex items-center justify-between">
              <span className="text-[13px] text-[#4B5874]">প্রশ্ন ১২ / ৫০</span>
              <span className="rounded-lg bg-[#FDEBEE] px-2.5 py-1 text-sm font-bold text-red">২৪:১৫</span>
            </div>
            <span className="block h-1.5 overflow-hidden rounded bg-[#E7F0F9]">
              <span className="block h-full w-[24%] bg-logo" />
            </span>
            <div className="grid grid-cols-10 gap-[5px]">
              {GRID.map((s, i) => (
                <span key={i} className={`h-[18px] rounded-[5px] ${s === 1 ? "bg-logo" : s === 2 ? "bg-[#F3C35B]" : "bg-[#E3E8F1]"}`} />
              ))}
            </div>
            <div className="flex flex-wrap gap-2 text-[11px] text-[#4B5874]">
              <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-[3px] bg-logo" />উত্তর দেওয়া</span>
              <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-[3px] bg-[#F3C35B]" />পরে দেখব</span>
              <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-[3px] bg-[#E3E8F1]" />বাকি</span>
            </div>
          </div>
        </div>

        <Card
          title="শুনে শুনে পড়া"
          text="প্রশ্ন, উত্তর আর ব্যাখ্যা অডিওতে। বাসে, অফিসের পথেও প্রস্তুতি চলবে।"
          art={
            <div className="flex h-[110px] items-center justify-center gap-3.5 rounded-2xl bg-brand-soft">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand text-white">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M7 5v14l12-7z" /></svg>
              </span>
              <span className="flex h-11 items-center gap-1">
                {WAVE.map((h, i) => (
                  <span key={i} className="w-1 rounded-sm bg-brand" style={{ height: h }} />
                ))}
              </span>
            </div>
          }
        />

        <Card
          title="ভুলগুলো আবার"
          text="ভুল করা প্রশ্ন আলাদা করে রিভিশন, আর কোন বিষয়ে দুর্বল তার পরিষ্কার হিসাব।"
          art={
            <div className="flex h-[110px] flex-col justify-center gap-2.5 rounded-2xl bg-amber-soft px-4.5 py-4">
              <span className="flex justify-between text-[13px]"><span>দুর্বল বিষয়</span><strong className="text-amber">Subnetting</strong></span>
              <span className="block h-2 overflow-hidden rounded bg-surface"><span className="block h-full w-[38%] bg-amber" /></span>
              <span className="flex justify-between text-[13px]"><span>Normalization</span><strong className="text-ok">ভালো</strong></span>
            </div>
          }
        />

        <Card
          title="লিখিত ও ভাইভা"
          text="বিগত লিখিত প্রশ্নের গোছানো উত্তর, খাতায় কী লিখবেন সেভাবে key points ধরে।"
          art={
            <div className="flex h-[110px] flex-col justify-center gap-[7px] rounded-2xl bg-ok-soft px-4.5 py-4">
              <span className="text-[13px] font-bold text-ok">লিখিত উত্তরের কাঠামো</span>
              <span className="block h-[7px] w-[90%] rounded bg-surface" />
              <span className="block h-[7px] w-[75%] rounded bg-surface" />
              <span className="block h-[7px] w-[82%] rounded bg-surface" />
            </div>
          }
        />

        {/* Circulars */}
        <div className="flex min-w-0 flex-[2_1_620px] flex-wrap items-center gap-6 rounded-3xl border border-line bg-surface p-7">
          <div className="flex min-w-0 flex-[1_1_240px] flex-col gap-2.5">
            <h3 className="text-[22px] font-bold">সার্কুলার, যোগ্যতা আর রিমাইন্ডার</h3>
            <p className="text-[15px] leading-relaxed text-muted">
              পদ ফলো করুন। যোগ্য কিনা মিলিয়ে দেখুন, আবেদনের শেষ তারিখ আর পরীক্ষার আগে নোটিফিকেশন পান।
            </p>
          </div>
          <div aria-hidden="true" className="flex min-w-0 flex-[1_1_300px] flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2.5 rounded-[14px] border border-line px-3.5 py-3">
              <span className="flex flex-col gap-1">
                <strong className="text-sm">বাংলাদেশ ব্যাংক — সহকারী পরিচালক (আইসিটি)</strong>
                <span className="flex flex-wrap gap-1.5">
                  <span className="rounded-md bg-brand-soft px-2 py-0.5 text-xs font-semibold text-brand">শেষ: ৩১ ডিসেম্বর</span>
                  <span className="rounded-md bg-ok-soft px-2 py-0.5 text-xs font-semibold text-ok">আপনি যোগ্য</span>
                </span>
              </span>
              <span className="rounded-lg bg-navy px-3 py-1.5 text-[13px] font-semibold text-surface">ফলো করছেন</span>
            </div>
            <div className="flex items-center justify-between gap-2.5 rounded-[14px] border border-line px-3.5 py-3">
              <span className="flex flex-col gap-1">
                <strong className="text-sm">বিদ্যুৎ উন্নয়ন বোর্ড — সহকারী প্রোগ্রামার</strong>
                <span className="self-start rounded-md bg-amber-soft px-2 py-0.5 text-xs font-semibold text-amber">প্রবেশপত্র প্রকাশিত</span>
              </span>
              <span className="rounded-lg border border-navy px-3 py-1.5 text-[13px] font-semibold text-navy">ফলো</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
