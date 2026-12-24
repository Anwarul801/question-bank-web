import Image from "next/image";
import Link from "next/link";
import { PlayIcon } from "@/components/ui/Icon";
import { SITE } from "@/lib/site";
import { AppCarousel } from "./AppCarousel";

const STEPS = [
  { n: "১", title: "পরীক্ষা বাছাই করুন", text: "যে পদের পরীক্ষা দেবেন সেটা বাছাই করলে প্রশ্ন সেই সিলেবাস অনুযায়ী সাজানো হয়।" },
  { n: "২", title: "পড়ুন আর অনুশীলন করুন", text: "বিষয় ধরে বিগত প্রশ্ন আর ব্যাখ্যা। ভুলগুলো আলাদা করে রিভিশন।" },
  { n: "৩", title: "লাইভ পরীক্ষায় নিজেকে মাপুন", text: "সবার সাথে একই সময়ে পরীক্ষা দিন, মেরিট লিস্টে নিজের অবস্থান দেখুন।" },
];

const FREE = ["সব বিগত প্রশ্ন ও ব্যাখ্যা", "লিখিত প্রশ্নের উত্তর", "মডেল ও লাইভ টেস্ট", "মেরিট লিস্ট ও র‍্যাঙ্ক", "শুনে শুনে পড়া", "সার্কুলার রিমাইন্ডার"];

export const FAQS = [
  ["লগইন ছাড়া কি ব্যবহার করা যায়?", "হ্যাঁ। প্রশ্ন পড়া, উত্তর ও ব্যাখ্যা দেখা, মডেল টেস্ট দেওয়া সবই লগইন ছাড়া করা যায়। রেজাল্ট, র‍্যাঙ্ক আর অগ্রগতি সেভ রাখতে চাইলে লগইন করবেন।"],
  ["সত্যিই কি সব ফ্রি?", "এখন সব ফিচার ফ্রি। কোনো সাবস্ক্রিপশন বা কার্ডের তথ্য লাগে না।"],
  ["কোন কোন পরীক্ষার প্রশ্ন আছে?", "বিসিএস, সরকারি ও বেসরকারি ব্যাংক, আইটি জব, পিএসসি, এনটিআরসিএ, প্রাথমিক শিক্ষক, বিভিন্ন সরকারি চাকরি, বিজেএস আর বিশ্ববিদ্যালয় ও এমএসসি ভর্তির বিগত প্রশ্ন আছে। নিয়মিত নতুন প্রশ্ন যোগ হচ্ছে।"],
  ["কোনো উত্তর ভুল মনে হলে কী করব?", "প্রশ্নের পাশের রিপোর্ট বাটনে চাপুন। আমরা যাচাই করে ঠিক করে দেব।"],
  ["অ্যাপ কোথায় পাব?", "Google Play থেকে ABC Question Bank ডাউনলোড করুন। ওয়েবসাইট আর অ্যাপে একই অ্যাকাউন্ট চলে।"],
];

export function HowItWorks() {
  return (
    <section className="reveal container-x pt-24">
      <h2 className="mb-9 text-3xl font-bold md:text-[40px]">তিন ধাপে প্রস্তুতি</h2>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(300px,1fr))] gap-5">
        {STEPS.map((s) => (
          <div key={s.n} className="flex flex-col gap-3 border-t-2 border-ink pt-5">
            <span className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-print font-display text-xl font-bold leading-none text-print">{s.n}</span>
            <strong className="text-xl">{s.title}</strong>
            <span className="text-[15px] leading-relaxed text-muted">{s.text}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

export function FreeBand() {
  return (
    <section className="reveal container-x pt-24">
      <div className="grid items-center gap-9 border-y-2 border-print py-10 md:grid-cols-[1.1fr_1fr] md:py-14">
        <div className="flex flex-col gap-4">
          <h2 className="text-balance text-3xl font-bold leading-tight md:text-[44px]">এখন সব ফ্রি, কার্ডের তথ্যও লাগবে না</h2>
          <p className="max-w-[52ch] text-lg leading-relaxed text-muted">লগইন শুধু রেজাল্ট, র‍্যাঙ্ক আর অগ্রগতি সেভ রাখার জন্য। চাইলে না করেও পড়তে পারবেন।</p>
          <Link href="/register" className="flex h-[52px] items-center self-start rounded-xl bg-red px-6 font-bold text-white transition-transform hover:text-white active:scale-[.97]">
            ফ্রি অ্যাকাউন্ট খুলুন
          </Link>
        </div>
        <ul className="grid gap-x-8 sm:grid-cols-2">
          {FREE.map((f) => (
            <li key={f} className="flex items-center gap-3 border-b border-line py-3.5 text-[17px]">
              <svg aria-hidden="true" viewBox="0 0 28 28" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" className="shrink-0 text-ok">
                <path d="M4 15 L11 23 L25 5" />
              </svg>
              {f}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Faq({ telegram, items }: { telegram?: string; items: string[][] }) {
  return (
    <section id="faq" className="reveal container-x flex scroll-mt-24 flex-wrap gap-12 pt-26">
      <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-3.5">
        <h2 className="text-3xl font-bold leading-tight md:text-[40px]">সাধারণ জিজ্ঞাসা</h2>
        <p className="text-base leading-relaxed text-muted">আর কিছু জানার থাকলে আমাদের জিজ্ঞেস করুন, আমরা উত্তর দেব।</p>
        {telegram ? (
          <a href={telegram} target="_blank" rel="noopener" className="flex h-[46px] items-center self-start rounded-xl border border-line bg-surface px-4.5 font-semibold">
            Telegram গ্রুপে যোগ দিন
          </a>
        ) : (
          <Link href="/contact" className="flex h-[46px] items-center self-start rounded-xl border border-line bg-surface px-4.5 font-semibold">
            যোগাযোগ করুন
          </Link>
        )}
      </div>
      <div className="flex min-w-0 flex-[2_1_560px] flex-col gap-2.5">
        {items.map(([q, a], i) => (
          <details key={q} open={i === 0} className="rounded-2xl border border-line bg-surface">
            <summary className="flex min-h-[60px] cursor-pointer items-center justify-between gap-3 px-5 py-3.5 text-[17px] font-semibold">
              {q}
              <span aria-hidden="true" className="faq-icon flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy-soft text-xl text-navy transition">
                +
              </span>
            </summary>
            <p className="px-5 pb-4.5 whitespace-pre-line text-base leading-loose text-muted">{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function AppCta({ telegram }: { telegram?: string }) {
  return (
    <section className="reveal container-x py-24">
      <div className="flex flex-wrap items-center justify-between gap-10 rounded-2xl bg-deep p-7 text-white md:p-12">
        <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-4">
          <h2 className="text-3xl font-bold leading-tight md:text-[44px]">ফোনেও একই প্রস্তুতি</h2>
          <p className="max-w-[50ch] text-lg leading-relaxed text-white/80">অ্যাপে পড়া, পরীক্ষা আর সার্কুলারের রিমাইন্ডার। ওয়েবসাইট আর অ্যাপে একই অ্যাকাউন্ট, অগ্রগতিও এক।</p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <a href={SITE.playStore} className="flex h-14 items-center gap-3 rounded-xl bg-white px-5.5 text-[#0B1B33] hover:text-[#0B1B33]">
              <PlayIcon size={22} />
              <span className="flex flex-col leading-tight">
                <span className="text-[11px]">ডাউনলোড করুন</span>
                <strong className="text-base">Google Play</strong>
              </span>
            </a>
            {telegram && (
              <a href={telegram} target="_blank" rel="noopener" className="flex h-14 items-center rounded-xl border border-white/35 px-5 font-semibold text-white hover:text-white">
                Telegram গ্রুপ
              </a>
            )}
          </div>
          <div className="mt-3 hidden items-center gap-4 sm:flex">
            <Image src="/images/app-qr.svg" alt="Google Play-তে ABC Question Bank অ্যাপের QR কোড" width={112} height={112} unoptimized className="rounded-lg bg-white p-1.5" />
            <span className="max-w-[18ch] text-[15px] text-white/80">ফোনের ক্যামেরায় স্ক্যান করলেই অ্যাপের পেজ খুলবে</span>
          </div>
        </div>
        <AppCarousel />
      </div>
    </section>
  );
}
