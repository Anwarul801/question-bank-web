import { cacheLife, cacheTag } from "next/cache";
import { plain, signedGet } from "./server-api";
import type { Prep, Question } from "./types";

// Public subject / topic / exam pages (API seo/*): a small fixed sample of questions a topic, never the whole bank.

export type SeoTopic = { slug: string; name: string; name_bn: string | null; side: "job" | "admission"; mcq: number; written: number };
export type SeoSubject = { slug: string; name: string; name_bn: string | null; mcq: number; written: number; topics: SeoTopic[] };
export type SeoSubjectPage = SeoSubject & { id: number; description: string | null; questions: Question[] };
export type SeoTopicPage = {
  subject: { id: number; slug: string; name: string; name_bn: string | null };
  topic: SeoTopic & { id: number };
  description: string | null;
  questions: Question[];
  more: SeoTopic[];
};
type Row = { slug: string; updated_at: string | null };
export type SeoSitemap = { tracks: Row[]; subjects: Row[]; topics: (Row & { subject: string })[]; questions: Row[] };

async function get<T>(rel: string) {
  "use cache";
  cacheTag("seo");
  const d = await signedGet<T>(rel);
  if (d) cacheLife("hours");
  else cacheLife("minutes");
  return d;
}
const safe = encodeURIComponent;
export const getSeoSubjects = () => get<SeoSubject[]>("seo/subjects");
export const getSeoSubject = (s: string) => get<SeoSubjectPage>(`seo/subjects/${safe(s)}`);
export const getSeoTopic = (s: string, t: string) => get<SeoTopicPage>(`seo/subjects/${safe(s)}/${safe(t)}`);
export const getSeoSitemap = () => get<SeoSitemap>("seo/sitemap");
export const getTrackPrep = (id: number) => get<Prep>(`prep?track_id=${id}`);

/** "নেটওয়ার্কিং (Networking)": people search in both. */
export const both = (x: { name: string; name_bn?: string | null }) => {
  const bn = x.name_bn?.trim();
  return bn && bn.toLowerCase() !== x.name.toLowerCase() ? `${bn} (${x.name})` : x.name;
};
export const short = (x: { name: string; name_bn?: string | null }) => x.name_bn?.trim() || x.name;

/** Google's "Education Q&A": questions with one right answer from us (QAPage is for answers sent in by users). */
export function quizLd(about: string, questions: Question[]) {
  return {
    "@context": "https://schema.org",
    "@type": "Quiz",
    name: about,
    about: { "@type": "Thing", name: about },
    inLanguage: "bn",
    hasPart: questions.map((q) => ({
      "@type": "Question",
      eduQuestionType: "Flashcard",
      text: plain(q.text, 500),
      acceptedAnswer: { "@type": "Answer", text: plain(`${q.options.find((o) => o.key === q.correct)?.text ?? ""} ${q.explanation || q.answer || ""}`, 800) },
    })),
  };
}
