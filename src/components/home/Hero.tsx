import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import type { HomeSettings } from "@/lib/types";
import { OmrSheet } from "./OmrSheet";

const TITLE: [string, string] = ["পরীক্ষার হলে বসার আগে", "এখানেই একবার বসুন"];
const TEXT = "বিগত সালের প্রশ্ন, বাংলায় ব্যাখ্যা আর সময় ধরে পরীক্ষা। যে পদের জন্য পড়ছেন, সব সেই অনুযায়ী সাজানো।";

export function Hero({ settings, words }: { settings?: HomeSettings; words: string[] }) {
  const [a, b] = settings?.title ?? TITLE;
  return (
    <section className="overflow-hidden border-b border-line bg-surface">
      <div className="container-x grid items-center gap-x-14 gap-y-12 py-12 lg:grid-cols-[1.12fr_1fr] lg:py-16">
        <div className="flex min-w-0 flex-col gap-6">
          <h1 className="text-balance text-[40px] font-extrabold leading-[1.14] tracking-tight sm:text-[54px] xl:text-[64px]">
            {a}
            {b && (
              <>
                <br />
                {b}
              </>
            )}
          </h1>
          <p className="max-w-[54ch] text-lg leading-relaxed text-muted">{settings?.text || TEXT}</p>

          <div className="flex max-w-[560px] flex-col gap-3">
            <form role="search" action="/questions" className="flex items-center gap-2 rounded-xl border-2 border-ink/80 bg-surface py-1 pl-3.5 pr-1 focus-within:border-navy">
              <Icon name="search" size={20} className="shrink-0 text-muted" />
              <label htmlFor="q" className="sr-only">
                প্রশ্ন খুঁজুন
              </label>
              <input id="q" name="search" type="search" placeholder="প্রশ্ন, টপিক বা প্রতিষ্ঠানের নাম লিখুন" className="h-12 min-w-0 flex-1 bg-transparent px-1 text-base outline-none placeholder:text-muted" />
              <button type="submit" className="h-12 rounded-lg bg-ink px-5 font-semibold text-surface">
                খুঁজুন
              </button>
            </form>
            {words.length > 0 && (
              <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[15px] text-muted">
                খুঁজে দেখুন:
                {words.map((w) => (
                  <Link key={w} href={`/questions?search=${encodeURIComponent(w)}`} className="py-1 font-semibold text-navy underline decoration-line underline-offset-4 hover:decoration-current">
                    {w}
                  </Link>
                ))}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link href="/questions" className="flex h-[52px] items-center rounded-xl bg-red px-6 font-bold text-white transition-transform hover:text-white active:scale-[.97]">
              অনুশীলন শুরু করুন
            </Link>
            <Link href="/past-exams" className="flex h-[52px] items-center rounded-xl border border-navy px-5 font-semibold text-navy transition-transform active:scale-[.97]">
              বিগত প্রশ্নপত্র দেখুন
            </Link>
          </div>
          <p className="text-[15px] text-muted">লগইন ছাড়াই শুরু করা যায়।</p>
        </div>

        <div className="flex justify-center lg:justify-end">
          <OmrSheet />
        </div>
      </div>
    </section>
  );
}
