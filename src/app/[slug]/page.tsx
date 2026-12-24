import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Html, Skeleton } from "@/components/ui/kit";
import { getPage, plain } from "@/lib/server-api";

// Pages written in the admin (Pages): about, privacy-policy, terms, refund-policy, contact …

export async function generateMetadata({ params }: PageProps<"/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = await getPage(slug);
  return p ? { alternates: { canonical: `/${p.slug}` }, title: p.title, description: plain(p.body) } : { title: "পাতা পাওয়া যায়নি" };
}

export default function Page({ params }: PageProps<"/[slug]">) {
  return (
    <div className="container-x max-w-[860px] pb-18 pt-10">
      <Suspense fallback={<Skeleton rows={2} />}>
        <Body params={params} />
      </Suspense>
    </div>
  );
}

async function Body({ params }: { params: PageProps<"/[slug]">["params"] }) {
  const { slug } = await params;
  const p = await getPage(slug);
  if (!p) notFound();
  return (
    <article className="rounded-2xl border border-line bg-surface p-6 md:p-10">
      <h1 className="mb-6 text-3xl font-bold md:text-4xl">{p.title}</h1>
      <Html html={p.body} className="text-[16px] leading-loose" />
    </article>
  );
}
