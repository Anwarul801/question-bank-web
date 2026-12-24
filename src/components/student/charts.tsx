"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { bn } from "@/lib/bn";

// Charts for the student dashboard. One hue (the theme's navy, which has its own dark-mode step),
// hairline grid, 2px lines, ringed markers, a hover layer and a screen-reader table for each.

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

export type TrendPoint = { id: number; title: string; date: string; pct: number; score: string };

/** Score (%) of the last tests, oldest → newest, with the average as a dashed reference line. */
export function ScoreTrend({ points, height = 230 }: { points: TrendPoint[]; height?: number }) {
  const [box, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const pad = { l: 38, r: 16, t: 14, b: 30 };
  const iw = Math.max(0, width - pad.l - pad.r);
  const ih = height - pad.t - pad.b;
  const n = points.length;
  const x = (i: number) => pad.l + (n <= 1 ? iw / 2 : (i / (n - 1)) * iw);
  const y = (v: number) => pad.t + ih - (Math.max(0, Math.min(100, v)) / 100) * ih;
  const avg = n ? points.reduce((a, p) => a + p.pct, 0) / n : 0;
  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.pct).toFixed(1)}`).join("");
  const area = n > 1 ? `${line}L${x(n - 1).toFixed(1)},${y(0)}L${x(0).toFixed(1)},${y(0)}Z` : "";
  const h = hover !== null ? points[hover] : null;

  const onMove = (e: React.PointerEvent<SVGRectElement>) => {
    if (!n) return;
    const r = e.currentTarget.getBoundingClientRect();
    const sx = e.clientX - r.left + pad.l - 10; // the hit area starts 10px left of the plot
    const i = n <= 1 ? 0 : Math.round(((sx - pad.l) / iw) * (n - 1));
    setHover(Math.max(0, Math.min(n - 1, i)));
  };

  return (
    <div ref={box} className="relative w-full" style={{ height }}>
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label={`শেষ ${bn(n)}টি পরীক্ষার স্কোর, গড় ${bn(Math.round(avg))}%`} className="block overflow-visible">
          {[0, 25, 50, 75, 100].map((t) => (
            <g key={t}>
              <line x1={pad.l} x2={width - pad.r} y1={y(t)} y2={y(t)} stroke="var(--line)" strokeWidth={1} />
              <text x={pad.l - 8} y={y(t)} dy="0.32em" textAnchor="end" className="fill-muted text-[11px] tabular-nums">
                {bn(t)}%
              </text>
            </g>
          ))}
          {area && <path d={area} fill="var(--navy)" opacity={0.1} />}
          {n > 0 && (
            <g>
              <line x1={pad.l} x2={width - pad.r} y1={y(avg)} y2={y(avg)} stroke="var(--muted)" strokeWidth={1.5} strokeDasharray="6 4" />
              <text x={pad.l + 6} y={y(avg) - 6} textAnchor="start" className="fill-muted text-[11px] font-semibold">
                গড় {bn(Math.round(avg))}%
              </text>
            </g>
          )}
          {n > 1 && <path d={line} fill="none" stroke="var(--navy)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />}
          {h && hover !== null && <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={y(0)} stroke="var(--muted)" strokeWidth={1} opacity={0.5} />}
          {points.map((p, i) => (
            <circle key={p.id} cx={x(i)} cy={y(p.pct)} r={hover === i ? 6 : i === n - 1 ? 5 : 4} fill="var(--navy)" stroke="var(--surface)" strokeWidth={2} />
          ))}
          {n > 0 && (
            <text x={x(n - 1)} y={y(points[n - 1].pct) - 12} textAnchor={n > 1 ? "end" : "middle"} className="fill-ink text-[12px] font-bold">
              {bn(Math.round(points[n - 1].pct))}%
            </text>
          )}
          {/* x labels: first and last test only */}
          {n > 0 && (
            <>
              <text x={x(0)} y={height - 8} textAnchor={n > 1 ? "start" : "middle"} className="fill-muted text-[11px]">
                {points[0].date}
              </text>
              {n > 1 && (
                <text x={x(n - 1)} y={height - 8} textAnchor="end" className="fill-muted text-[11px]">
                  {points[n - 1].date}
                </text>
              )}
            </>
          )}
          <rect x={pad.l - 10} y={0} width={iw + 20} height={height} fill="transparent" onPointerMove={onMove} onPointerLeave={() => setHover(null)} />
        </svg>
      )}
      {h && hover !== null && (
        <div
          role="status"
          className="pointer-events-none absolute z-10 w-[210px] rounded-xl border border-line bg-surface px-3 py-2.5 text-[13px] shadow-card"
          style={{ left: Math.min(Math.max(0, x(hover) - 105), Math.max(0, width - 210)), top: Math.max(0, y(h.pct) - 92) }}
        >
          <strong className="line-clamp-1 text-ink">{h.title}</strong>
          <span className="flex items-center justify-between gap-2 text-muted">
            <span>{h.date}</span>
            <span className="font-bold text-ink">
              {h.score}, {bn(Math.round(h.pct))}%
            </span>
          </span>
        </div>
      )}
      <div className="sr-only">
      <table>
        <caption>পরীক্ষাভিত্তিক স্কোর</caption>
        <thead>
          <tr>
            <th>পরীক্ষা</th>
            <th>তারিখ</th>
            <th>স্কোর</th>
          </tr>
        </thead>
        <tbody>
          {points.map((p) => (
            <tr key={p.id}>
              <td>{p.title}</td>
              <td>{p.date}</td>
              <td>
                {p.score} ({bn(Math.round(p.pct))}%)
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </div>
  );
}

const WEEKDAYS = ["রবি", "সোম", "মঙ্গল", "বুধ", "বৃহঃ", "শুক্র", "শনি"];
const dkey = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

/** Study days of the last `weeks` weeks as a calendar grid (columns = weeks, rows = weekdays). */
export function ActivityHeatmap({ days, now, weeks = 9 }: { days: string[]; now: Date | null; weeks?: number }) {
  const [tip, setTip] = useState<string | null>(null);
  if (!now) return <div className="h-[220px] animate-pulse rounded-xl bg-bg" />;
  const set = new Set(days);
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const start = new Date(end);
  start.setDate(end.getDate() - end.getDay() - (weeks - 1) * 7); // a Sunday
  const cols: { key: string; label: string; on: boolean; future: boolean; today: boolean }[][] = [];
  let studied = 0;
  for (let w = 0; w < weeks; w++) {
    const col = [];
    for (let d = 0; d < 7; d++) {
      const day = new Date(start);
      day.setDate(start.getDate() + w * 7 + d);
      const k = dkey(day);
      const future = day > end;
      const on = !future && set.has(k);
      if (on) studied++;
      col.push({ key: k, label: day.toLocaleDateString("bn-BD", { day: "numeric", month: "short", weekday: "short" }), on, future, today: k === dkey(end) });
    }
    cols.push(col);
  }
  // Last 30 days, and the longest run in the window.
  let last30 = 0;
  for (let i = 0; i < 30; i++) {
    const d = new Date(end);
    d.setDate(end.getDate() - i);
    if (set.has(dkey(d))) last30++;
  }
  let best = 0;
  let run = 0;
  for (const c of cols.flat())
    if (c.future) break;
    else if (c.on) best = Math.max(best, ++run);
    else run = 0;

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-2">
        <div className="grid grid-rows-7 gap-[4px] text-[10.5px] text-muted" aria-hidden="true">
          {WEEKDAYS.map((d, i) => (
            <span key={d} className={`flex items-center ${i % 2 ? "" : "invisible"}`}>
              {d}
            </span>
          ))}
        </div>
        <div className="grid gap-[4px]" style={{ gridTemplateColumns: `repeat(${weeks}, minmax(0, 1fr))` }} role="grid" aria-label={`গত ${bn(weeks)} সপ্তাহে ${bn(studied)} দিন পড়েছেন`}>
          {cols.map((col, i) => (
            <div key={i} className="grid grid-rows-7 justify-items-center gap-[4px]" role="row">
              {col.map((c) => (
                <span
                  key={c.key}
                  role="gridcell"
                  aria-label={`${c.label}: ${c.future ? "" : c.on ? "পড়েছেন" : "পড়েননি"}`}
                  onPointerEnter={() => !c.future && setTip(`${c.label}, ${c.on ? "পড়েছেন" : "পড়েননি"}`)}
                  onPointerLeave={() => setTip(null)}
                  className={`aspect-square w-full max-w-[28px] rounded-[5px] ${c.future ? "bg-transparent" : c.on ? "bg-navy" : "bg-bg ring-1 ring-inset ring-line"} ${c.today ? "outline outline-2 outline-offset-1 outline-red" : ""}`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <span className="min-h-4">{tip ?? `গত ${bn(weeks)} সপ্তাহে ${bn(studied)} দিন`}</span>
        <span className="flex items-center gap-3">
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-[3px] bg-bg ring-1 ring-inset ring-line" /> পড়েননি
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-[3px] bg-navy" /> পড়েছেন
          </span>
        </span>
      </div>
      <dl className="grid grid-cols-2 gap-2 border-t border-line pt-4">
        <div className="flex flex-col gap-0.5 rounded-xl bg-bg px-3 py-2.5">
          <dt className="text-xs text-muted">গত ৩০ দিনে</dt>
          <dd className="text-lg font-bold">{bn(last30)} দিন</dd>
        </div>
        <div className="flex flex-col gap-0.5 rounded-xl bg-bg px-3 py-2.5">
          <dt className="text-xs text-muted">সবচেয়ে লম্বা ধারা</dt>
          <dd className="text-lg font-bold">{bn(best)} দিন</dd>
        </div>
      </dl>
    </div>
  );
}

export type MasteryRow = { id: number; name: string; total: number; seen: number; answered: number; correct: number };

/** Per subject: how much of the bank is covered (meter) and the accuracy there (text). */
export function MasteryBars({ rows }: { rows: MasteryRow[] }) {
  return (
    <ul className="flex flex-col gap-3.5">
      {rows.map((r) => {
        const cover = r.total ? Math.min(1, r.seen / r.total) : 0;
        const acc = r.answered ? Math.round((r.correct / r.answered) * 100) : null;
        return (
          <li key={r.id}>
            <Link href={`/questions?subject_id=${r.id}`} className="group flex flex-col gap-1.5 text-ink hover:text-ink">
              <span className="flex items-baseline justify-between gap-3 text-[14px]">
                <strong className="truncate font-semibold group-hover:text-navy">{r.name}</strong>
                <span className="shrink-0 tabular-nums">
                  <strong>{bn(Math.round(cover * 100))}%</strong>
                  <span className="text-xs text-muted">, {bn(Math.min(r.seen, r.total))}/{bn(r.total)}</span>
                </span>
              </span>
              <span className="relative h-2 overflow-hidden rounded-full bg-navy-soft" title={acc !== null ? `নির্ভুল ${bn(acc)}%` : undefined}>
                <span className="absolute inset-y-0 left-0 rounded-full bg-navy transition-[width] duration-700" style={{ width: `${Math.max(cover * 100, cover > 0 ? 2 : 0)}%` }} />
              </span>
              <span className="text-xs text-muted">{acc !== null ? `নির্ভুল ${bn(acc)}%, ${bn(r.answered)}টি উত্তর` : "এখনো উত্তর দেননি"}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** A small trend line for a stat tile (no axes); the latest point is marked. */
export function Sparkline({ values, width = 96, height = 32 }: { values: number[]; width?: number; height?: number }) {
  if (values.length < 2) return null;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => [(i / (values.length - 1)) * (width - 6) + 3, height - 3 - ((v - min) / span) * (height - 6)]);
  const last = pts[pts.length - 1];
  return (
    <svg width={width} height={height} aria-hidden="true" className="overflow-visible">
      <polyline points={pts.map((p) => p.join(",")).join(" ")} fill="none" stroke="var(--muted)" strokeOpacity={0.55} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={last[0]} cy={last[1]} r={4} fill="var(--navy)" stroke="var(--surface)" strokeWidth={2} />
    </svg>
  );
}
