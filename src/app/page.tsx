import { AppCta, Faq, FAQS, FreeBand, HowItWorks } from "@/components/home/Closing";
import { HomeDataProvider } from "@/components/home/HomeData";
import { DailyQuestion } from "@/components/home/DailyQuestion";
import { FeatureBento } from "@/components/home/FeatureBento";
import { Hero } from "@/components/home/Hero";
import { PapersLive } from "@/components/home/PapersLive";
import { OrgStrip, StatsBar, type Stat } from "@/components/home/StatsBar";
import { Subjects } from "@/components/home/Subjects";
import { TrackPicker } from "@/components/track/TrackPicker";
import { FALLBACK_TRACKS } from "@/data/tracks-fallback";
import { getHome, getSupport, getTracks } from "@/lib/api";
import { bn } from "@/lib/bn";
import { findByName } from "@/lib/tracks";

const count = (n: number) => bn(n.toLocaleString("en-IN"));

export default async function HomePage() {
  // Same cached request as the layout (deduplicated by Next).
  const tracks = (await getTracks()) ?? FALLBACK_TRACKS;

  // The same default track as useActiveTrack(): IT Jobs until the visitor picks one.
  const first = findByName(tracks, "IT Jobs") ?? tracks[0];
  const [home, support] = await Promise.all([first ? getHome(first.id) : null, getSupport()]);

  const t = home?.totals;
  const stats: Stat[] = [
    ...(t
      ? ([
          t.mcq && { n: `${count(t.mcq)}টি`, label: "MCQ প্রশ্ন", icon: "book" },
          t.written && { n: `${count(t.written)}টি`, label: "লিখিত প্রশ্নের উত্তর", icon: "pen" },
          t.past_exams && { n: `${count(t.past_exams)}টি`, label: "বিগত প্রশ্নপত্র", icon: "file" },
        ].filter(Boolean) as Stat[])
      : []),
    { n: `${bn(tracks.length)}টি`, label: "পরীক্ষার বিভাগ", icon: "grid" },
  ];

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <Hero />
      <StatsBar stats={stats} />
      {!!home?.institutions.length && <OrgStrip orgs={home.institutions} />}
      <TrackPicker />
      <HomeDataProvider initial={home}>
        <DailyQuestion />
        <FeatureBento />
        <PapersLive />
        <Subjects />
      </HomeDataProvider>
      <HowItWorks />
      <FreeBand />
      <Faq telegram={support.telegram} />
      <AppCta telegram={support.telegram} />
    </>
  );
}
