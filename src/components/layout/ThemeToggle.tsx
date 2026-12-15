"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";

export const THEME_KEY = "abc.theme";

/** Runs before paint (in <head>) so the page never flashes the wrong theme. */
export const themeScript = `try{var t=localStorage.getItem('${THEME_KEY}');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}`;

export function ThemeToggle({ withLabel = false, className = "" }: { withLabel?: boolean; className?: string }) {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem(THEME_KEY, next ? "dark" : "light");
    } catch {
      /* ignore */
    }
  };

  const label = dark ? "লাইট মোড চালু করুন" : "ডার্ক মোড চালু করুন";

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={withLabel ? undefined : label}
      className={`flex items-center justify-center gap-2 rounded-xl border border-line bg-surface font-semibold text-ink ${
        withLabel ? "h-[46px] px-4" : "h-11 w-11"
      } ${className}`}
    >
      <Icon name={dark ? "sun" : "moon"} size={withLabel ? 18 : 20} />
      {withLabel && label}
    </button>
  );
}
