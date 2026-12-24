import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { btn } from "@/components/ui/btn";
import { PublicHead } from "@/components/ui/Crumbs";
import { Skeleton } from "@/components/ui/kit";
import { getTracks, type TrackNode } from "@/lib/api";
import { bn } from "@/lib/bn";
import { both, getTrackPrep, short } from "@/lib/seo";
import { descendants } from "@/lib/tracks";

type Props = PageProps<"/tracks/[slug]">;

async function load(slug: string) {
  const track = ((await getTracks()) ?? []).flatMap((n): TrackNode[] => [n, ...descendants(n)]).find((n) => n.slug === slug);
  const d = track ? await getTrackPrep(track.id) : null;
  return track && d && d.papers > 0 ? { track, d } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const x = await load((await params).slug);
  if (!x) return { title: "পরীক্ষা পাওয়া যায়নি", robots: { index: false } };
  return {
    title: `${both(x.track)}: বিগত প্রশ্ন ও প্রস্তুতি`,
    description: `${short(x.track)} পরীক্ষার ${bn(x.d.papers)}টি বিগত প্রশ্নপত্র সমাধানসহ, কোন টপিক কতবার এসেছে আর মডেল টেস্ট। বেশি আসা টপিক: ${x.d.topics.slice(0, 4).map((t) => t.name).join(", ")}।`,
    alternates: { canonical: `/tracks/${x.track.slug}` },
  };
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<div className="container-x pt-8"><Skeleton rows={3} /></div>}>
      <Track params={params} />
    </Suspense>
  );
}

/** One exam: its past papers and what they asked most. */
async function Track({ params }: { params: Props["params"] }) {
  const x = await load((await params).slug);
  if (!x) notFound();
  const { track, d } = x;
  const path = `/tracks/${track.slug}`;
  const children = track.children ?? [];
  return (
    <>
      <PublicHead crumbs={[["বিগত প্রশ্ন", "/past-exams"], [short(track), path]]} path={path} title={`${both(track)}: বিগত প্রশ্ন ও প্রস্তুতি`} sub={`${bn(d.papers)}টি প্রশ্নপত্রের ${bn(d.questions)}টি প্রশ্ন, সমাধানসহ।`}>
        <Link href={`/prep?track=${track.id}`} className={btn.navy}>
          পড়ার রুটিন বানান
        </Link>
        <Link href={`/syllabus/${track.id}?title=${encodeURIComponent(short(track))}`} className={btn.ghost}>
          সিলেবাস ও বিশ্লেষণ
        </Link>
      </PublicHead>
      <div className="container-x grid items-start gap-x-12 gap-y-9 pb-18 pt-9 lg:grid-cols-2">
        <section>
          <h2 className="border-b-2 border-print pb-1.5 text-xl font-bold">বিগত প্রশ্নপত্র</h2>
          <ul>
            {d.recent_papers.map((p) => (
              <li key={p.id} className="border-b border-line">
                <Link href={`/past-exams/${p.slug || p.id}`} className="block py-3 leading-snug text-ink hover:text-navy">
                  <strong className="block font-semibold">{p.title}</strong>
                  <span className="text-sm text-muted">
                    {[p.year ? bn(p.year) : null, `${bn(p.questions_count ?? 0)}টি প্রশ্ন`, p.cut_off?.mark != null ? `কাট-অফ ${bn(p.cut_off.mark)}` : null].filter(Boolean).join(", ")}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2 className="border-b-2 border-print pb-1.5 text-xl font-bold">সবচেয়ে বেশি আসা টপিক</h2>
          <ol>
            {d.topics.slice(0, 20).map((t) => (
              <li key={t.id} className="flex justify-between gap-3 border-b border-line py-2.5">
                <span className="leading-snug">
                  {t.name} <span className="text-sm text-muted">({t.subject})</span>
                </span>
                <span className="shrink-0 text-sm tabular-nums">{bn(t.count)} বার</span>
              </li>
            ))}
          </ol>
        </section>
        {children.length > 0 && (
          <section className="lg:col-span-2">
            <h2 className="border-b-2 border-print pb-1.5 text-xl font-bold">এর ভেতরের পরীক্ষা</h2>
            <Children list={children} />
          </section>
        )}
      </div>
    </>
  );
}

/** Only the ones that have a page (papers of their own). */
async function Children({ list }: { list: TrackNode[] }) {
  const with_ = await Promise.all(list.map(async (c) => ((await getTrackPrep(c.id))?.papers ? c : null)));
  return (
    <ul className="flex flex-wrap gap-x-7">
      {list.map((c, i) => (
        <li key={c.id}>
          <Link href={with_[i] ? `/tracks/${c.slug}` : `/syllabus/${c.id}?title=${encodeURIComponent(short(c))}`} className="block py-2.5">
            {short(c)}
          </Link>
        </li>
      ))}
    </ul>
  );
}
