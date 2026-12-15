"use client";

import { useEffect, useRef, useState } from "react";
import { btn, PageBody, PageHead } from "@/components/ui/kit";
import { Icon } from "@/components/ui/Icon";
import { bn } from "@/lib/bn";
import { Seg } from "./shared";

/** Teletalk application sizes: photo 300×300 px up to 100 KB, signature 300×80 px up to 60 KB. */
type Preset = { key: "photo" | "signature"; label: string; width: number; height: number; maxKb: number };
const PHOTO: Preset = { key: "photo", label: "ছবি", width: 300, height: 300, maxKb: 100 };
const SIGNATURE: Preset = { key: "signature", label: "স্বাক্ষর", width: 300, height: 80, maxKb: 60 };

function loadImage(file: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const im = new Image();
    im.onload = () => {
      URL.revokeObjectURL(url);
      resolve(im);
    };
    im.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("bad image"));
    };
    im.src = url; // browsers apply the photo's EXIF orientation when drawing
  });
}

const toBlob = (c: HTMLCanvasElement, q: number) => new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", q));

/** Crop to the preset's shape (centre), resize, optional black & white, JPEG under the size limit. */
async function resize(file: Blob, p: Preset, bw: boolean): Promise<Blob | null> {
  const im = await loadImage(file);
  const sw0 = im.naturalWidth;
  const sh0 = im.naturalHeight;
  if (!sw0 || !sh0) return null;
  const target = p.width / p.height;
  const ratio = sw0 / sh0;
  let sx = 0;
  let sy = 0;
  let sw = sw0;
  let sh = sh0;
  if (ratio > target) {
    sw = Math.round(sh0 * target);
    sx = Math.floor((sw0 - sw) / 2);
  } else if (ratio < target) {
    sh = Math.round(sw0 / target);
    sy = Math.floor((sh0 - sh) / 2);
  }

  // Step down in halves for a clean result from big camera photos.
  let src: CanvasImageSource = im;
  let cw = sw;
  let ch = sh;
  let ox = sx;
  let oy = sy;
  while (cw / 2 > p.width && ch / 2 > p.height) {
    const step = document.createElement("canvas");
    step.width = Math.round(cw / 2);
    step.height = Math.round(ch / 2);
    const sctx = step.getContext("2d")!;
    sctx.imageSmoothingQuality = "high";
    sctx.drawImage(src, ox, oy, cw, ch, 0, 0, step.width, step.height);
    src = step;
    cw = step.width;
    ch = step.height;
    ox = 0;
    oy = 0;
  }

  const c = document.createElement("canvas");
  c.width = p.width;
  c.height = p.height;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(src, ox, oy, cw, ch, 0, 0, p.width, p.height);

  if (bw) {
    // grayscale, contrast 1.5, brightness 1.1 (like the app)
    const data = ctx.getImageData(0, 0, c.width, c.height);
    const d = data.data;
    for (let i = 0; i < d.length; i += 4) {
      const g = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      const v = Math.max(0, Math.min(255, ((g - 128) * 1.5 + 128) * 1.1));
      d[i] = d[i + 1] = d[i + 2] = v;
    }
    ctx.putImageData(data, 0, 0);
  }

  const max = p.maxKb * 1024;
  let q = 0.95;
  let out = await toBlob(c, q);
  while (out && out.size > max && q > 0.2) {
    q -= 0.07;
    out = await toBlob(c, q);
  }
  return out;
}

export function PhotoResizerView({ kind }: { kind: "photo" | "signature" }) {
  const [preset, setPreset] = useState<Preset>(kind === "signature" ? SIGNATURE : PHOTO);
  const [source, setSource] = useState<File | null>(null);
  const [result, setResult] = useState<{ blob: Blob; url: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [bw, setBw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);
  const gallery = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const isPhoto = preset.key === "photo";

  // Make the picture again whenever the source, size or black & white changes.
  useEffect(() => {
    if (!source) return;
    let live = true;
    let url: string | null = null;
    setBusy(true);
    setError(null);
    resize(source, preset, bw && !isPhoto)
      .then((blob) => {
        if (!live) return;
        if (!blob) {
          setError("ছবিটি পড়া যায়নি। অন্য ছবি দিন।");
          setResult(null);
          return;
        }
        url = URL.createObjectURL(blob);
        setResult({ blob, url });
      })
      .catch(() => {
        if (!live) return;
        setError("ছবিটি পড়া যায়নি। অন্য ছবি দিন।");
        setResult(null);
      })
      .finally(() => live && setBusy(false));
    return () => {
      live = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [source, preset, bw, isPhoto]);

  const choose = (p: Preset) => {
    setPreset(p);
    setBw(false);
  };

  const take = (f: File | null | undefined) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) return setError("শুধু ছবি (JPG / PNG) দিন।");
    setSource(f);
  };

  const fileName = `${preset.key}_${preset.width}x${preset.height}.jpg`;
  const kb = result ? (result.blob.size / 1024).toFixed(1) : "0";
  const fits = result ? result.blob.size <= preset.maxKb * 1024 : false;

  const share = async () => {
    if (!result) return;
    const file = new File([result.blob], fileName, { type: "image/jpeg" });
    try {
      await navigator.share({ files: [file], title: fileName });
    } catch {
      /* cancelled */
    }
  };
  const canShare = typeof navigator !== "undefined" && "canShare" in navigator && !!result && navigator.canShare?.({ files: [new File([result.blob], fileName, { type: "image/jpeg" })] });

  return (
    <>
      <PageHead icon="image" title="ছবি ও স্বাক্ষর রিসাইজ" sub="টেলিটকে আবেদনের মাপে ছবি আর স্বাক্ষর, এক ক্লিকে।" />
      <PageBody>
        <div className="mx-auto grid w-full max-w-[1000px] grid-cols-1 gap-5 lg:grid-cols-[1fr_360px]">
          <div className="flex flex-col gap-4">
            <Seg labels={["ছবি · ৩০০×৩০০", "স্বাক্ষর · ৩০০×৮০"]} value={isPhoto ? 0 : 1} onChange={(i) => choose(i === 0 ? PHOTO : SIGNATURE)} />

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDrag(true);
              }}
              onDragLeave={() => setDrag(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDrag(false);
                take(e.dataTransfer.files?.[0]);
              }}
              className={`relative flex min-h-[320px] flex-col items-center justify-center gap-4 rounded-[24px] border-2 border-dashed p-6 transition ${drag ? "border-navy bg-navy-soft" : "border-line bg-surface"}`}
            >
              {busy ? (
                <div className="flex flex-col items-center gap-3 text-muted">
                  <span className="h-10 w-10 animate-spin rounded-full border-4 border-line border-t-navy" />
                  ছবি তৈরি হচ্ছে…
                </div>
              ) : result ? (
                <>
                  <div className="rounded-lg border border-line bg-white p-1 shadow-md [background-image:repeating-conic-gradient(#f2f2f2_0_25%,#fff_0_50%)] [background-size:16px_16px]">
                    {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
                    <img src={result.url} alt="রিসাইজ করা ছবি" width={preset.width} height={preset.height} className={isPhoto ? "h-[220px] w-[220px]" : "h-auto w-[300px] max-w-full"} />
                  </div>
                  <div className="flex flex-wrap justify-center gap-2">
                    <span className="rounded-full bg-navy-soft px-3 py-1 text-[13px] font-semibold text-navy">
                      {bn(preset.width)}×{bn(preset.height)} px
                    </span>
                    <span className={`rounded-full px-3 py-1 text-[13px] font-semibold ${fits ? "bg-ok-soft text-ok" : "bg-brand-soft text-brand"}`}>
                      {bn(kb)} KB {fits ? `· ${bn(preset.maxKb)} KB-এর মধ্যে` : `· ${bn(preset.maxKb)} KB-এর বেশি`}
                    </span>
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center gap-3 text-center text-muted">
                  <span className="flex h-20 w-20 items-center justify-center rounded-3xl bg-bg">
                    <Icon name={isPhoto ? "user" : "pen"} size={38} />
                  </span>
                  <strong className="text-[17px] text-ink">ছবি এখানে টেনে আনুন বা নিচ থেকে বেছে নিন</strong>
                  <span className="text-sm">JPG বা PNG · যেকোনো মাপের ছবি</span>
                </div>
              )}
            </div>

            {error && <p className="rounded-2xl bg-brand-soft px-4 py-3 text-[15px] text-brand">{error}</p>}

            {!isPhoto && source && (
              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-[18px] border border-line bg-surface px-4.5 py-3.5">
                <span className="font-semibold">সাদা-কালো ও পরিষ্কার করুন</span>
                <input type="checkbox" checked={bw} onChange={(e) => setBw(e.target.checked)} className="peer sr-only" />
                <span className="relative h-7 w-12 rounded-full bg-line transition peer-checked:bg-ok after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-5" />
              </label>
            )}

            <div className="grid grid-cols-2 gap-3">
              <button type="button" disabled={busy} onClick={() => gallery.current?.click()} className={`${btn.ghost} h-12`}>
                <Icon name="image" size={18} /> ছবি বেছে নিন
              </button>
              <button type="button" disabled={busy} onClick={() => camera.current?.click()} className={`${btn.ghost} h-12`}>
                <Icon name="camera" size={18} /> ক্যামেরা
              </button>
            </div>
            <input ref={gallery} type="file" accept="image/*" hidden onChange={(e) => (take(e.target.files?.[0]), (e.target.value = ""))} />
            <input ref={camera} type="file" accept="image/*" capture={isPhoto ? "user" : "environment"} hidden onChange={(e) => (take(e.target.files?.[0]), (e.target.value = ""))} />

            {result && (
              <div className="flex flex-col gap-2 sm:flex-row">
                <a href={result.url} download={fileName} className={`${btn.primary} h-13 flex-1 text-[16px]`}>
                  <Icon name="download" size={19} /> ডাউনলোড করুন
                </a>
                {canShare && (
                  <button type="button" onClick={share} className={`${btn.navy} h-13`}>
                    <Icon name="share" size={18} /> শেয়ার
                  </button>
                )}
              </div>
            )}
          </div>

          <aside className="flex flex-col gap-3 lg:sticky lg:top-24 lg:self-start">
            <div className="flex flex-col gap-3 rounded-[20px] bg-navy-soft p-5 text-navy">
              <strong className="text-[16px]">{isPhoto ? "আবেদনের ছবি" : "আবেদনের স্বাক্ষর"}</strong>
              <p className="text-[14.5px] font-medium leading-relaxed">
                {isPhoto
                  ? "টেলিটকে আবেদনের ছবি: ৩০০×৩০০ পিক্সেল, সর্বোচ্চ ১০০ KB। সাদা বা হালকা ব্যাকগ্রাউন্ডে সামনে থেকে তোলা সাম্প্রতিক ছবি দিন। সার্কুলারে অন্য মাপ থাকলে সেটাই মানুন।"
                  : "টেলিটকে আবেদনের স্বাক্ষর: ৩০০×৮০ পিক্সেল, সর্বোচ্চ ৬০ KB। সাদা কাগজে কালো কালিতে সই করে কাছ থেকে ছবি তুলুন।"}
              </p>
            </div>
            <ul className="flex flex-col gap-2.5 rounded-[20px] border border-line bg-surface p-5 text-[14px] leading-relaxed text-muted">
              <li className="flex gap-2.5">
                <Icon name="check" size={17} className="mt-0.5 shrink-0 text-ok" stroke={2.6} />
                ছবির মাঝখান থেকে ঠিক মাপে কেটে নেওয়া হয়।
              </li>
              <li className="flex gap-2.5">
                <Icon name="check" size={17} className="mt-0.5 shrink-0 text-ok" stroke={2.6} />
                মাপের সীমার মধ্যে সবচেয়ে ভালো মানের JPG বানানো হয়।
              </li>
              <li className="flex gap-2.5">
                <Icon name="shield" size={17} className="mt-0.5 shrink-0 text-ok" />
                ছবি আপনার ব্রাউজারেই তৈরি হয়, কোথাও আপলোড হয় না।
              </li>
            </ul>
          </aside>
        </div>
      </PageBody>
    </>
  );
}
