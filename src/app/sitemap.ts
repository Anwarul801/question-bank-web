import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { apiGet } from "@/lib/api";
import { getSeoSitemap } from "@/lib/seo";
import { SITE } from "@/lib/site";

type Row = { slug: string; updated_at: string | null };
type Data = { tracks: Row[]; past_exams: Row[]; circulars: Row[]; pages: Row[] };

async function data() {
  "use cache";
  cacheLife("hours");
  return apiGet<Data>("sitemap-data");
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [d, seo] = await Promise.all([data(), getSeoSitemap()]);
  const u = (path: string, at?: string | null) => ({ url: `${SITE.url}${path}`, lastModified: at ?? undefined });
  const fixed = ["/", "/subjects", "/questions", "/past-exams", "/exams", "/live-exams", "/routine", "/circulars", "/practice", "/syllabus", "/omr", "/salary", "/discussion", "/prep", "/tools", "/tools/photo", "/tools/typing", "/contact", "/register"].map((p) => u(p));
  if (!d) return fixed;
  return [
    ...fixed,
    ...(seo?.tracks ?? []).map((t) => u(`/tracks/${t.slug}`, t.updated_at)),
    ...(seo?.subjects ?? []).map((s) => u(`/subjects/${s.slug}`, s.updated_at)),
    ...(seo?.topics ?? []).map((t) => u(`/subjects/${t.subject}/${t.slug}`, t.updated_at)),
    // Only the public sample (5 a topic), never a list of the whole bank
    ...(seo?.questions ?? []).map((q) => u(`/questions/${q.slug}`, q.updated_at)),
    ...d.past_exams.map((e) => u(`/past-exams/${e.slug}`, e.updated_at)),
    ...d.circulars.map((c) => u(`/circulars/${c.slug}`, c.updated_at)),
    ...d.pages.filter((p) => p.slug !== "contact").map((p) => u(`/${p.slug}`, p.updated_at)),
  ];
}
