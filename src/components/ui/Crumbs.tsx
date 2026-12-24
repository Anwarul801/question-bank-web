import Link from "next/link";
import { jsonLdText } from "@/lib/server-api";
import { SITE } from "@/lib/site";

/** Breadcrumb for people and, as BreadcrumbList, for search engines. The last item is the page itself. */
export function Crumbs({ items, path, className = "" }: { items: [name: string, href: string][]; path: string; className?: string }) {
  const all: [string, string][] = [["হোম", "/"], ...items.slice(0, -1), [items[items.length - 1][0], path]];
  const ld = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: all.map(([name, href], i) => ({ "@type": "ListItem", position: i + 1, name, item: `${SITE.url}${href === "/" ? "" : href}` })),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdText(ld) }} />
      <nav aria-label="অবস্থান" className={`flex flex-wrap items-center gap-1.5 text-sm text-muted ${className}`}>
        {all.map(([name, href], i) =>
          i === all.length - 1 ? (
            <span key={href} className="font-semibold text-ink">
              {name}
            </span>
          ) : (
            <span key={href} className="flex items-center gap-1.5">
              <Link href={href} className="text-muted">
                {name}
              </Link>
              <span aria-hidden="true">›</span>
            </span>
          ),
        )}
      </nav>
    </>
  );
}

/** Title beside the timing marks, as in PageHead, for pages made on the server. */
export function PublicHead({ crumbs, path, title, sub, children }: { crumbs: [string, string][]; path: string; title: string; sub?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <section className="border-b border-line bg-surface">
      <div className="container-x flex flex-col gap-4 py-7">
        <Crumbs items={crumbs} path={path} />
        <div className="flex gap-4">
          <span aria-hidden="true" className="timing-y w-3 shrink-0 self-stretch" />
          <div className="flex min-w-0 flex-col gap-1">
            <h1 className="text-[28px] font-bold leading-tight md:text-[36px]">{title}</h1>
            {sub && <p className="max-w-[70ch] text-muted">{sub}</p>}
          </div>
        </div>
        {children && <div className="flex flex-wrap gap-2">{children}</div>}
      </div>
    </section>
  );
}
