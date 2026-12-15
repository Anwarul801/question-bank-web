"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { bn } from "@/lib/bn";

const SLIDES = [
  ["/images/app-home.jpg", "অ্যাপের হোম: আজকের লক্ষ্য আর দৈনিক প্রস্তুতি"],
  ["/images/app-study.jpg", "পড়াশোনা: বিষয়ভিত্তিক প্রশ্নব্যাংক"],
  ["/images/app-question.jpg", "প্রশ্ন: উত্তর ও ব্যাখ্যাসহ, কোন পরীক্ষায় এসেছে তাও"],
  ["/images/app-exams.jpg", "পরীক্ষা: লাইভ পরীক্ষা ও মডেল টেস্টের তালিকা"],
  ["/images/app-jobs.jpg", "চাকরি: সার্কুলার ও রিমাইন্ডার"],
];

/** App screenshots, auto-advancing every 4 s (paused on hover and for reduced motion). */
export function AppCarousel() {
  const [slide, setSlide] = useState(0);
  const [hold, setHold] = useState(false);
  const n = SLIDES.length;

  useEffect(() => {
    if (hold || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setSlide((s) => (s + 1) % n), 4000);
    return () => clearInterval(t);
  }, [hold, n]);

  return (
    <div className="flex min-w-[300px] flex-[0_1_420px] flex-col items-center gap-3.5">
      <div
        role="region"
        aria-roledescription="carousel"
        aria-label="ABC Question Bank অ্যাপের স্ক্রিনশট"
        onMouseEnter={() => setHold(true)}
        onMouseLeave={() => setHold(false)}
        className="relative w-[360px] max-w-full"
      >
        <div className="aspect-[9/16] w-full overflow-hidden rounded-[28px] bg-[#0E3A66] shadow-[0_40px_80px_rgba(0,0,0,.45),0_0_0_1px_rgba(255,255,255,.14)]">
          <div className="flex h-full transition-transform duration-[600ms] ease-out" style={{ transform: `translateX(-${slide * 100}%)` }}>
            {SLIDES.map(([src, alt], i) => (
              <Image
                key={src}
                src={src}
                alt={alt}
                width={720}
                height={1280}
                priority={i === 0}
                sizes="360px"
                aria-hidden={i !== slide}
                className="block h-full w-full flex-[0_0_100%] object-cover"
              />
            ))}
          </div>
        </div>
        <button
          type="button"
          aria-label="আগের স্ক্রিনশট"
          onClick={() => setSlide((slide + n - 1) % n)}
          className="absolute left-1.5 top-1/2 -mt-[22px] flex h-11 w-11 items-center justify-center rounded-full bg-white text-deep shadow-[0_10px_24px_rgba(0,0,0,.3)] sm:-left-[22px]"
        >
          <Icon name="chevLeft" size={20} stroke={2.4} />
        </button>
        <button
          type="button"
          aria-label="পরের স্ক্রিনশট"
          onClick={() => setSlide((slide + 1) % n)}
          className="absolute right-1.5 top-1/2 -mt-[22px] flex h-11 w-11 items-center justify-center rounded-full bg-white text-deep shadow-[0_10px_24px_rgba(0,0,0,.3)] sm:-right-[22px]"
        >
          <Icon name="chevRight" size={20} stroke={2.4} />
        </button>
      </div>
      <div className="flex items-center gap-0.5">
        {SLIDES.map((_, i) => (
          <button
            key={i}
            type="button"
            aria-label={`স্ক্রিনশট ${bn(i + 1)}`}
            aria-current={i === slide ? "true" : undefined}
            onClick={() => setSlide(i)}
            className="flex h-11 w-8 items-center justify-center"
          >
            <span className={`block h-2 rounded transition-all ${i === slide ? "w-[26px] bg-white" : "w-2 bg-white/40"}`} />
          </button>
        ))}
      </div>
    </div>
  );
}
