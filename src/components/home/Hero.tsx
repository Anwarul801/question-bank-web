import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { AppCarousel } from "./AppCarousel";

const ASSURANCES = ["সম্পূর্ণ ফ্রি", "লগইন ছাড়াই শুরু", "বাংলায় ব্যাখ্যা"];

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-deep text-white">
      <div aria-hidden="true" className="absolute -right-36 -top-56 h-[720px] w-[720px] rounded-full bg-[radial-gradient(circle,rgba(76,150,220,.45),transparent_65%)]" />
      <div aria-hidden="true" className="absolute -bottom-72 -left-52 h-[560px] w-[560px] rounded-full bg-[radial-gradient(circle,rgba(208,26,58,.35),transparent_65%)]" />
      <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,.08)_1px,transparent_1px)] bg-[size:28px_28px]" />

      <div className="container-x relative flex flex-wrap items-center gap-12 pb-36 pt-16 md:pt-[72px]">
        <div className="flex min-w-0 flex-[1_1_540px] flex-col gap-6">
          <span className="flex items-center gap-2 self-start rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-sm font-medium">
            <span className="h-2 w-2 rounded-full bg-[#5FD38D]" />
            বিসিএস · ব্যাংক · আইটি · সরকারি চাকরি · ভর্তি
          </span>
          <h1 className="text-4xl font-extrabold leading-[1.12] tracking-tight sm:text-5xl md:text-[60px]">
            যে পরীক্ষা দেবেন,
            <br />
            ঠিক{" "}
            <span className="relative whitespace-nowrap text-[#FFB3BF]">
              সেই পরীক্ষার
              <span aria-hidden="true" className="absolute inset-x-0 bottom-0.5 h-1.5 rounded bg-red/85" />
            </span>{" "}
            প্রস্তুতি।
          </h1>
          <p className="max-w-[560px] text-lg leading-relaxed text-[#C9D8EA] md:text-[19px]">
            বিগত সালের MCQ, লিখিত আর ভাইভা প্রশ্ন, বাংলায় ব্যাখ্যাসহ। কোন প্রশ্ন কোন পরীক্ষায় এসেছে তাও দেখবেন, আর অনুশীলন শুরু করবেন লগইন ছাড়াই।
          </p>

          <form role="search" action="/questions" className="flex max-w-[580px] items-center gap-2 rounded-2xl bg-white py-1.5 pl-4 pr-1.5 shadow-[0_18px_40px_rgba(0,0,0,.25)]">
            <Icon name="search" size={20} className="shrink-0 text-[#4B5874]" />
            <label htmlFor="q" className="sr-only">
              প্রশ্ন খুঁজুন
            </label>
            <input
              id="q"
              name="search"
              type="search"
              placeholder="যেমন: Subnetting, Normalization, বাংলাদেশ ব্যাংক ২০২৪"
              className="min-w-0 flex-1 bg-transparent px-1.5 text-base text-[#0B1B33] outline-none placeholder:text-[#6B7790]"
            />
            <button type="submit" className="h-[50px] rounded-xl bg-red px-6 text-base font-semibold text-white">
              খুঁজুন
            </button>
          </form>

          <div className="flex flex-wrap gap-3">
            <Link href="/questions" className="flex h-[52px] items-center gap-2 rounded-[14px] bg-white px-6 text-base font-bold text-deep hover:text-deep">
              অনুশীলন শুরু করুন
              <Icon name="arrow" size={18} stroke={2.4} />
            </Link>
            <Link href="/past-exams" className="flex h-[52px] items-center rounded-[14px] border border-white/35 px-5 text-base font-semibold text-white hover:text-white">
              বিগত প্রশ্নপত্র দেখুন
            </Link>
          </div>

          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-[#C9D8EA]">
            {ASSURANCES.map((a) => (
              <li key={a} className="flex items-center gap-1.5">
                <Icon name="check" size={16} stroke={3} className="text-[#7FE0A6]" />
                {a}
              </li>
            ))}
          </ul>
        </div>

        <AppCarousel />
      </div>
    </section>
  );
}
