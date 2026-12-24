"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { btn } from "@/components/ui/btn";
import { Icon } from "@/components/ui/Icon";
import { bn, nth } from "@/lib/bn";
import { SITE } from "@/lib/site";

export type CardData = { title: string; score: number; total: number; correct: number; wrong: number; skipped: number; rank?: number | null; participants?: number | null };

const W = 1080;
const INK = "#0b1b33";
const RED = "#c9304d";
const PEN = "#1c3f94";
const MUTED = "#4b5874";
const num = (n: number) => bn(Math.round(n * 100) / 100);

/** Breaks text into at most `max` lines that fit `width`; the last one ends with … when cut. */
function lines(c: CanvasRenderingContext2D, text: string, width: number, max: number) {
  const out: string[] = [];
  let line = "";
  for (const w of text.split(/\s+/)) {
    const next = line ? `${line} ${w}` : w;
    if (c.measureText(next).width <= width || !line) line = next;
    else {
      out.push(line);
      line = w;
    }
  }
  out.push(line);
  if (out.length > max) {
    out.length = max;
    while (c.measureText(out[max - 1] + "…").width > width && out[max - 1].length > 1) out[max - 1] = [...out[max - 1]].slice(0, -1).join("");
    out[max - 1] += "…";
  }
  return out;
}

const image = (src: string) =>
  new Promise<HTMLImageElement | null>((resolve) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = () => resolve(null);
    i.src = src;
  });

/** The card: a marked answer sheet with the score written on it in red. 1080 × 1080, for Facebook. */
async function draw(d: CardData, name: string | null): Promise<Blob | null> {
  const display = '"Anek Bangla Variable", "Hind Siliguri", sans-serif';
  const body = '"Hind Siliguri", sans-serif';
  const sample = "ক০১২";
  await Promise.all([document.fonts.load(`800 60px ${display}`, sample), document.fonts.load(`600 34px ${body}`, sample), document.fonts.load(`400 34px ${body}`, sample)]).catch(() => {});
  const cv = document.createElement("canvas");
  cv.width = cv.height = W;
  const c = cv.getContext("2d");
  if (!c) return null;
  c.fillStyle = "#e7f0f9";
  c.fillRect(0, 0, W, W);
  c.fillStyle = "#fffdfd";
  c.fillRect(50, 50, W - 100, W - 100);
  c.strokeStyle = "#efb9c3";
  c.lineWidth = 2;
  c.strokeRect(50, 50, W - 100, W - 100);
  c.fillStyle = INK;
  for (let y = 84; y < W - 90; y += 42) c.fillRect(72, y, 30, 11);

  const x = 150;
  const right = W - 100;
  const text = (s: string, px: number, py: number, font: string, color = INK, align: CanvasTextAlign = "left") => {
    c.font = font;
    c.fillStyle = color;
    c.textAlign = align;
    c.fillText(s, px, py);
  };
  const logo = await image("/images/logo.png");
  if (logo) {
    const h = 84;
    c.drawImage(logo, right - (logo.width * h) / logo.height, 82, (logo.width * h) / logo.height, h);
  }
  text("উত্তরপত্র", x, 140, `800 52px ${display}`, RED);
  c.fillStyle = RED;
  c.fillRect(x, 186, right - x, 5);

  c.font = `700 46px ${display}`;
  let y = 262;
  for (const l of lines(c, d.title, right - x, 2)) {
    text(l, x, y, `700 46px ${display}`);
    y += 60;
  }
  if (name) text(name, x, y + 4, `600 36px ${body}`, MUTED);

  // the score, as an examiner writes it: over a line, in a circle
  const cx = right - 175;
  const cy = 585;
  c.strokeStyle = RED;
  c.lineWidth = 9;
  c.lineCap = "round";
  c.beginPath();
  c.ellipse(cx, cy, 172, 158, -0.12, 0.35, Math.PI * 2 + 0.62);
  c.stroke();
  const s = num(d.score);
  text(s, cx, cy - 8, `800 ${s.length > 5 ? 76 : 100}px ${display}`, RED, "center");
  c.fillStyle = RED;
  c.fillRect(cx - 82, cy + 18, 164, 6);
  text(num(d.total), cx, cy + 86, `700 58px ${display}`, RED, "center");

  // how the answers went
  const row = (label: string, value: string, color: string, ry: number) => {
    c.beginPath();
    c.arc(x + 24, ry - 14, 24, 0, Math.PI * 2);
    c.fillStyle = color;
    c.fill();
    text(value, x + 78, ry, `800 58px ${display}`);
    const w = c.measureText(value).width;
    text(label, x + 98 + w, ry, `400 38px ${body}`, MUTED);
  };
  row("টা ঠিক", bn(d.correct), "#0f7a3d", 520);
  row("টা ভুল", bn(d.wrong), RED, 620);
  row("টা বাদ", bn(d.skipped), "#c3ccda", 720);

  if (d.rank && d.participants) {
    c.fillStyle = PEN;
    c.fillRect(x, 805, right - x, 92);
    text(`মেধাতালিকায় ${nth(d.rank)}, ${bn(d.participants)} জনের মধ্যে`, (x + right) / 2, 866, `700 42px ${display}`, "#ffffff", "center");
  }
  const host = SITE.url.replace(/^https?:\/\//, "");
  text("ABC Question Bank", x, 975, `700 34px ${display}`);
  if (!/localhost|127\.0/.test(host)) text(host, right, 975, `600 32px ${body}`, "#124e84", "right");
  return new Promise((r) => cv.toBlob(r, "image/png"));
}

/** "রেজাল্ট কার্ড": makes the picture in the browser; the phone's share sheet or a download. The name is only on it when wanted. */
export function ResultCardButton({ data }: { data: CardData }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [withName, setWithName] = useState(true);
  const [pic, setPic] = useState<{ url: string; file: File } | null>(null);
  const [failed, setFailed] = useState(false);
  const name = withName ? (user?.name ?? null) : null;
  const key = JSON.stringify([data, name]);

  useEffect(() => {
    if (!open) return;
    let live = true;
    let url = "";
    const [d, who] = JSON.parse(key) as [CardData, string | null];
    draw(d, who)
      .then((b) => {
        if (!live) return;
        if (!b) return setFailed(true);
        url = URL.createObjectURL(b);
        setPic({ url, file: new File([b], "abc-result.png", { type: "image/png" }) });
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [open, key]);

  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className={`${btn.outline} self-start`}>
        <Icon name="share" size={17} />
        রেজাল্ট কার্ড বানান
      </button>
    );
  const canShare = !!pic && typeof navigator !== "undefined" && !!navigator.canShare?.({ files: [pic.file] });
  return (
    <div className="flex w-full flex-wrap items-center gap-6 rounded-xl border border-line bg-surface p-5">
      {pic ? (
        // eslint-disable-next-line @next/next/no-img-element -- made in this browser
        <img src={pic.url} alt={`রেজাল্ট কার্ড: ${data.title}, ${num(data.score)} / ${num(data.total)}`} width={280} height={280} className="pop w-[280px] max-w-full rounded" />
      ) : (
        <div className="aspect-square w-[280px] max-w-full animate-pulse rounded bg-bg" />
      )}
      <div className="flex min-w-0 flex-[1_1_240px] flex-col gap-3">
        <strong className="text-xl">আপনার রেজাল্ট কার্ড</strong>
        {failed ? <p className="text-brand">এই ব্রাউজারে ছবি বানানো গেল না।</p> : <p className="text-muted">Facebook, Messenger বা WhatsApp-এ শেয়ার করতে পারেন।</p>}
        {user && (
          <label className="flex min-h-10 items-center gap-2.5">
            <input type="checkbox" checked={withName} onChange={(e) => setWithName(e.target.checked)} className="h-5 w-5 accent-[var(--navy)]" />
            কার্ডে আমার নাম দেখান
          </label>
        )}
        <div className="flex flex-wrap gap-2">
          {canShare && (
            <button type="button" onClick={() => navigator.share({ files: [pic.file], title: data.title }).catch(() => {})} className={btn.primary}>
              শেয়ার করুন
            </button>
          )}
          {pic && (
            <a href={pic.url} download="abc-result.png" className={canShare ? btn.ghost : btn.primary}>
              <Icon name="download" size={17} /> ছবি সেভ করুন
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
