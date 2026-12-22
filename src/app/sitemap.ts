import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { apiGet } from "@/lib/api";
import { SITE } from "@/lib/site";

type Row = { slug: string; updated_at: string | null };
type Data = { tracks: Row[]; past_exams: Row[]; circulars: Row[]; pages: Row[] };

async function data() {
  "use cache";
  cacheLife("hours");
  return apiGet<Data>("sitemap-data");
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const d = await data();
  const u = (path: string, at?: string | null) => ({ url: `${SITE.url}${path}`, lastModified: at ?? undefined });
  const fixed = ["/", "/questions", "/past-exams", "/exams", "/live-exams", "/circulars", "/practice", "/syllabus", "/omr", "/salary", "/discussion", "/tools", "/tools/photo", "/tools/typing", "/contact", "/register"].map((p) => u(p));
  if (!d) return fixed;
  return [
    ...fixed,
    ...d.circulars.map((c) => u(`/circulars/${c.slug}`, c.updated_at)),
    ...d.pages.filter((p) => p.slug !== "contact").map((p) => u(`/${p.slug}`, p.updated_at)),
  ];
}
