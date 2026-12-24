"use client";

import { useEffect, useRef, useState } from "react";

/** [ref, inView]: moving demos run only while they are on the screen. */
export function useInView<T extends Element>(threshold = 0.35) {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold });
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return [ref, inView] as const;
}

export const lessMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
