import Image from "next/image";
import Link from "next/link";
import { PlayIcon } from "@/components/ui/Icon";
import type { Support, TrackNode } from "@/lib/api";
import { SITE } from "@/lib/site";
import { findByName } from "@/lib/tracks";

const COLS = [
  {
    title: "চাকরির প্রস্তুতি",
    links: [
      ["বিসিএস", "t:BCS"],
      ["সরকারি ব্যাংক", "t:Bank"],
      ["আইটি জব", "t:IT Jobs"],
      ["পিএসসি (নন-ক্যাডার)", "t:PSC (Non-Cadre)"],
      ["এনটিআরসিএ", "t:NTRCA"],
      ["প্রাথমিক শিক্ষক নিয়োগ", "t:Primary Teacher"],
    ],
  },
  {
    title: "ভর্তি প্রস্তুতি",
    links: [
      ["বিশ্ববিদ্যালয় ভর্তি", "t:University Admission"],
      ["মেডিকেল ও ডেন্টাল", "t:Medical & Dental"],
      ["প্রকৌশল", "t:Engineering (BUET, CKRUET)"],
      ["গুচ্ছ (জিএসটি)", "t:GST Cluster"],
      ["নার্সিং ভর্তি", "t:Nursing"],
      ["এমএসসি ভর্তি", "t:M.Sc Admission"],
    ],
  },
  {
    title: "ফিচার",
    links: [
      ["সব বিষয় ও টপিক", "/subjects"],
      ["প্রশ্ন ব্যাংক", "/questions"],
      ["বিগত প্রশ্ন", "/past-exams"],
      ["মডেল টেস্ট", "/exams"],
      ["লাইভ পরীক্ষা", "/live-exams"],
      ["পরীক্ষার রুটিন", "/routine"],
      ["লিখিত প্রস্তুতি", "/questions?type=written"],
      ["চাকরির সার্কুলার", "/circulars"],
      ["আমার ড্যাশবোর্ড", "/dashboard"],
      ["প্রিমিয়াম প্ল্যান", "/pricing"],
    ],
  },
  {
    title: "সাহায্য",
    links: [
      ["সাধারণ জিজ্ঞাসা", "/#faq"],
      ["প্রশ্ন পাঠান", "/account/submit"],
      ["যোগাযোগ ও ভুল জানানো", "/contact"],
      ["আমাদের সম্পর্কে", "/about"],
    ],
  },
];

export function Footer({ tracks, support }: { tracks: TrackNode[]; support: Support }) {
  // "t:<English name>" → that track's syllabus and question analysis page
  const resolve = (href: string) => {
    if (!href.startsWith("t:")) return href;
    const node = findByName(tracks, href.slice(2));
    return node ? `/syllabus/${node.id}` : "/#pick";
  };

  return (
    <footer className="bg-deeper text-[#C9D8EA]">
      <div className="container-x flex flex-wrap gap-x-12 gap-y-10 pb-10 pt-16">
        <div className="flex min-w-0 flex-[1.4_1_300px] flex-col gap-4">
          <Link href="/" aria-label="ABC Question Bank, হোম" className="flex flex-col items-start gap-2.5 text-white hover:text-white">
            <Image
              src="/images/logo.png"
              alt="ABC Question Bank"
              width={611}
              height={320}
              style={{ height: 76, width: "auto" }}
              className="block rounded-lg bg-white px-1.5 py-1"
            />
            <span className="text-[13px] text-[#9FB3CB]">চাকরির প্রস্তুতি, এক অ্যাপে</span>
          </Link>
          <p className="max-w-[360px] text-[15px] leading-relaxed">
            বিসিএস, ব্যাংক, আইটি, শিক্ষক নিয়োগ, বিভিন্ন সরকারি চাকরি আর বিশ্ববিদ্যালয় ভর্তির প্রস্তুতি। বিগত প্রশ্ন থেকে লাইভ পরীক্ষা পর্যন্ত, সব এক জায়গায়।
          </p>
          <a
            href={SITE.playStore}
            className="flex h-[52px] items-center gap-2.5 self-start rounded-xl bg-white px-4 text-deeper hover:text-deeper"
          >
            <PlayIcon />
            <span className="flex flex-col leading-tight">
              <span className="text-[11px]">অ্যাপ ডাউনলোড</span>
              <strong className="text-[15px]">Google Play</strong>
            </span>
          </a>
          <div className="flex flex-wrap gap-2">
            {[
              ["Facebook", support.facebook],
              ["YouTube", support.youtube],
              ["Telegram", support.telegram],
            ].filter(([, href]) => href).map(([name, href]) => (
              <a
                key={name}
                href={href}
                target="_blank"
                rel="noopener"
                className="flex h-10 items-center rounded-lg border border-white/20 px-3.5 text-sm font-semibold text-white"
              >
                {name}
              </a>
            ))}
          </div>
        </div>
        {COLS.map((col) => (
          <nav key={col.title} aria-label={col.title} className="flex min-w-0 flex-[1_1_160px] flex-col gap-3 text-sm">
            <strong className="mb-1 text-[15px] text-white">{col.title}</strong>
            {col.links.map(([text, href]) => (
              <Link key={text} href={resolve(href)} className="text-[#C9D8EA]">
                {text}
              </Link>
            ))}
          </nav>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="container-x flex flex-wrap justify-between gap-x-6 gap-y-2.5 pb-6 pt-5 text-[13px] text-[#9FB3CB]">
          <span>© ২০২৬ ABC Learning। সর্বস্বত্ব সংরক্ষিত।</span>
          <span className="flex flex-wrap gap-x-5 gap-y-2">
            <Link href="/privacy-policy" className="text-[#C9D8EA]">গোপনীয়তা নীতি</Link>
            <Link href="/terms" className="text-[#C9D8EA]">শর্তাবলি</Link>
            <Link href="/delete-account" className="text-[#C9D8EA]">অ্যাকাউন্ট ডিলিট</Link>
            <Link href="/contact" className="text-[#C9D8EA]">যোগাযোগ</Link>
          </span>
        </div>
      </div>
    </footer>
  );
}
