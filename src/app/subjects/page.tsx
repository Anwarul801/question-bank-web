import type { Metadata } from "next";
import Link from "next/link";
import { PublicHead } from "@/components/ui/Crumbs";
import { bn } from "@/lib/bn";
import { both, getSeoSubjects, short } from "@/lib/seo";

export const metadata: Metadata = {
  title: "বিষয়ভিত্তিক MCQ প্রশ্ন ও উত্তর",
  description: "চাকরি ও ভর্তি পরীক্ষার সব বিষয় ও টপিক এক জায়গায়: বিগত MCQ প্রশ্ন, সঠিক উত্তর আর বাংলায় ব্যাখ্যা।",
  alternates: { canonical: "/subjects" },
};

export default async function Page() {
  const list = (await getSeoSubjects()) ?? [];
  return (
    <>
      <PublicHead crumbs={[["সব বিষয়", "/subjects"]]} path="/subjects" title="বিষয়ভিত্তিক MCQ প্রশ্ন ও উত্তর" sub="বিষয় বেছে নিন, তারপর টপিক। প্রতিটি প্রশ্নের সঠিক উত্তর আর ব্যাখ্যা আছে।" />
      <div className="container-x pb-18 pt-9">
        {list.length === 0 && <p className="text-muted">বিষয়গুলো এখন দেখানো যাচ্ছে না। একটু পরে আবার দেখুন।</p>}
        <div className="gap-10 md:columns-2 xl:columns-3">
          {list.map((s) => (
            <section key={s.slug} className="mb-9 break-inside-avoid">
              <h2 className="border-b-2 border-print pb-1.5 text-xl font-bold">
                <Link href={`/subjects/${s.slug}`} className="text-ink hover:text-navy">
                  {both(s)}
                </Link>
              </h2>
              <p className="py-1.5 text-sm text-muted">{bn(s.mcq)}টি MCQ</p>
              <ul>
                {s.topics.map((t) => (
                  <li key={t.slug}>
                    <Link href={`/subjects/${s.slug}/${t.slug}`} className="block py-1.5 leading-snug">
                      {short(t)}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </>
  );
}
