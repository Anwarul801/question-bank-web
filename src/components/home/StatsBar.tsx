"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { bn } from "@/lib/bn";
import { lessMotion } from "@/lib/use-in-view";

export type Stat = { n: number; label: string };

/** Counts up once when it comes into view. The page itself holds the real number (search engines, no JS). */
function Count({ n }: { n: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [v, setV] = useState(n);
  useEffect(() => {
    const el = ref.current;
    if (!el || lessMotion() || el.getBoundingClientRect().top < innerHeight) return; // already seen: leave it
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const tick = (t: number) => {
        const p = Math.min(1, (t - t0) / 1100);
        setV(Math.round(n * (1 - (1 - p) ** 3)));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [n]);
  return <span ref={ref}>{bn(v.toLocaleString("en-IN"))}</span>;
}

export function StatsBar({ stats }: { stats: Stat[] }) {
  return (
    <section aria-label="সংখ্যায়" className="container-x pt-12">
      <dl className="grid grid-cols-2 gap-x-8 gap-y-7 md:flex md:justify-between">
        {stats.map((s) => (
          <div key={s.label} className="flex flex-col-reverse">
            <dt className="text-muted">{s.label}</dt>
            <dd className="font-display text-[38px] font-bold leading-tight tabular-nums md:text-[46px]">
              <Count n={s.n} />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Institutions whose papers are in the bank, passing by. The second copy only closes the loop. */
export function OrgStrip({ orgs }: { orgs: { id: number; name: string }[] }) {
  const list = (copy: boolean) => (
    <ul aria-hidden={copy || undefined} className="flex shrink-0 flex-wrap items-center gap-x-10 pr-10 md:flex-nowrap">
      {orgs.map((o) => (
        <li key={o.id} className="whitespace-nowrap">
          <Link href={`/past-exams?institution_id=${o.id}`} tabIndex={copy ? -1 : undefined} className="block py-3 font-display text-lg font-semibold text-muted hover:text-navy">
            {o.name}
          </Link>
        </li>
      ))}
    </ul>
  );
  return (
    <section aria-label="যেসব প্রতিষ্ঠানের প্রশ্ন আছে" className="marquee-box mt-10 overflow-hidden border-y border-line">
      <div className={`flex w-max [&>ul]:flex-nowrap ${orgs.length > 4 ? "marquee" : "mx-auto"}`}>
        {list(false)}
        {orgs.length > 4 && list(true)}
      </div>
    </section>
  );
}
