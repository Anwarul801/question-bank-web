import type { Metadata } from "next";
import { Fragment } from "react";
import { AppCta, Faq, FAQS, FreeBand, HowItWorks } from "@/components/home/Closing";
import { HomeDataProvider } from "@/components/home/HomeData";
import { DailyQuestion } from "@/components/home/DailyQuestion";
import { Board } from "@/components/home/Board";
import { FeatureTour } from "@/components/home/FeatureTour";
import { NoticeBar } from "@/components/home/NoticeBar";
import { Hero } from "@/components/home/Hero";
import { PapersLive } from "@/components/home/PapersLive";
import { OrgStrip, StatsBar, type Stat } from "@/components/home/StatsBar";
import { Subjects } from "@/components/home/Subjects";
import { TrackPicker } from "@/components/track/TrackPicker";
import { FALLBACK_TRACKS } from "@/data/tracks-fallback";
import { getHome, getSupport, getTracks } from "@/lib/api";
import { jsonLdText } from "@/lib/server-api";
import { SITE } from "@/lib/site";
import { findByName } from "@/lib/tracks";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function HomePage() {
  // Same cached request as the layout (deduplicated by Next).
  const tracks = (await getTracks()) ?? FALLBACK_TRACKS;

  // The same default track as useActiveTrack(): IT Jobs until the visitor picks one.
  const first = findByName(tracks, "IT Jobs") ?? tracks[0];
  const [home, support] = await Promise.all([first ? getHome(first.id) : null, getSupport()]);

  const t = home?.totals;
  const set = home?.settings;
  const stats: Stat[] = [
    { n: t?.mcq ?? 0, label: "MCQ প্রশ্ন" },
    { n: t?.written ?? 0, label: "লিখিত প্রশ্নের উত্তর" },
    { n: t?.past_exams ?? 0, label: "বিগত প্রশ্নপত্র" },
    { n: t?.institutions ?? 0, label: "প্রতিষ্ঠান" },
    { n: tracks.length, label: "পরীক্ষার বিভাগ" },
  ].filter((s) => s.n > 0);

  const faqs = set?.faqs.length ? set.faqs : FAQS;
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
  };

  const siteLd = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", "@id": `${SITE.url}/#site`, name: SITE.name, url: SITE.url, inLanguage: "bn", publisher: { "@id": `${SITE.url}/#org` } },
      { "@type": "EducationalOrganization", "@id": `${SITE.url}/#org`, name: SITE.name, url: SITE.url, logo: `${SITE.url}/images/logo.png`, sameAs: [support.facebook, support.youtube, support.telegram, SITE.playStore].filter(Boolean) },
    ],
  };

  // Admin › Website Home decides which sections show and in what order.
  const sections: Record<string, React.ReactNode> = {
    board: <Board />,
    features: <FeatureTour />,
    pick: <TrackPicker />,
    daily: <DailyQuestion />,
    papers: <PapersLive />,
    subjects: <Subjects />,
    steps: <HowItWorks />,
    free: <FreeBand />,
    faq: <Faq telegram={support.telegram} items={faqs} />,
    app: <AppCta telegram={support.telegram} />,
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdText(faqJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdText(siteLd) }} />
      <NoticeBar key={set?.notice?.text} notice={set?.notice} />
      <Hero settings={set} words={set?.search_words.length ? set.search_words : (home?.subjects ?? []).slice(0, 3).map((s) => s.name)} />
      <StatsBar stats={stats} />
      {!!home?.institutions.length && <OrgStrip orgs={home.institutions} />}
      <HomeDataProvider initial={home}>
        {(set?.sections ?? Object.keys(sections)).map((k) => (
          <Fragment key={k}>{sections[k]}</Fragment>
        ))}
      </HomeDataProvider>
      <div className="pb-8" />
    </>
  );
}
