import { AppCta, Faq, FAQS, FreeBand, HowItWorks } from "@/components/home/Closing";
import { DailyQuestion } from "@/components/home/DailyQuestion";
import { FeatureBento } from "@/components/home/FeatureBento";
import { Hero } from "@/components/home/Hero";
import { PapersLive } from "@/components/home/PapersLive";
import { OrgStrip, StatsBar, type Stat } from "@/components/home/StatsBar";
import { Subjects } from "@/components/home/Subjects";
import { TrackPicker } from "@/components/track/TrackPicker";
import { FALLBACK_TRACKS } from "@/data/tracks-fallback";
import { getTracks } from "@/lib/api";
import { bn } from "@/lib/bn";

const ORGS = [
  "সরকারি কর্ম কমিশন",
  "বাংলাদেশ ব্যাংক",
  "ব্যাংকার্স সিলেকশন কমিটি",
  "এনটিআরসিএ",
  "প্রাথমিক শিক্ষা অধিদপ্তর",
  "জুডিশিয়াল সার্ভিস কমিশন",
  "পাওয়ার সেক্টর",
  "পেট্রোবাংলা",
  "BTCL",
  "ঢাকা বিশ্ববিদ্যালয়",
];

export default async function HomePage() {
  // Same cached request as the layout (deduplicated by Next).
  const tracks = (await getTracks()) ?? FALLBACK_TRACKS;

  // TODO: question counts — add totals to GET config or GET home and show them here.
  const stats: Stat[] = [
    { n: "৯,০০০+", label: "MCQ, ব্যাখ্যাসহ", icon: "book" },
    { n: "৫,৬০০+", label: "লিখিত প্রশ্নের উত্তর", icon: "pen" },
    { n: "১৮টি", label: "IT বিষয়", icon: "grid" },
    { n: `${bn(tracks.length)}টি`, label: "পরীক্ষার বিভাগ", icon: "file" },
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
      <OrgStrip orgs={ORGS} />
      <TrackPicker />
      <DailyQuestion />
      <FeatureBento />
      <PapersLive />
      <Subjects />
      <HowItWorks />
      <FreeBand />
      <Faq />
      <AppCta />
    </>
  );
}
