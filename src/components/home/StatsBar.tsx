import Link from "next/link";
import { Icon, tone, type IconName } from "@/components/ui/Icon";

export type Stat = { n: string; label: string; icon: IconName };

export function StatsBar({ stats }: { stats: Stat[] }) {
  return (
    <section className="container-x relative -mt-[72px]">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(210px,1fr))] gap-5 rounded-[20px] border border-line bg-surface px-7 py-6 shadow-card">
        {stats.map((s, i) => (
          <div key={s.label} className="flex items-center gap-3.5">
            <span className={`flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-[14px] ${tone(i)}`}>
              <Icon name={s.icon} size={22} />
            </span>
            <span className="flex flex-col">
              <strong className="font-display text-[30px] leading-tight">{s.n}</strong>
              <span className="text-sm text-muted">{s.label}</span>
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

export function OrgStrip({ orgs }: { orgs: { id: number; name: string }[] }) {
  return (
    <section className="container-x flex flex-col items-center gap-4 pt-11">
      <span className="text-[13px] font-bold tracking-[1.5px] text-muted">যেসব প্রতিষ্ঠানের প্রশ্ন আছে</span>
      <div className="flex flex-wrap justify-center gap-2.5">
        {orgs.map((o) => (
          <span key={o.id} className="rounded-full border border-line bg-surface px-4 py-2 text-sm font-semibold">
            {o.name}
          </span>
        ))}
        <Link href="/past-exams" className="rounded-full px-4 py-2 text-sm font-bold text-navy">
          সব প্রতিষ্ঠান →
        </Link>
      </div>
    </section>
  );
}
