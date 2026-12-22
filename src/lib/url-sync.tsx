"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef } from "react";

function Watch({ onChange, skipFirst }: { onChange: (sp: URLSearchParams) => void; skipFirst?: boolean }) {
  const s = useSearchParams().toString();
  const last = useRef(skipFirst ? s : null);
  const cb = useRef(onChange);
  useEffect(() => {
    cb.current = onChange;
  });
  useEffect(() => {
    if (last.current === s) return;
    last.current = s;
    cb.current(new URLSearchParams(s));
  }, [s]);
  return null;
}

/**
 * Calls onChange with the page's ?query: on opening (unless skipFirst) and when a link to the same page changes it
 * (the header menu: /exams → /exams?tab=2 does not mount the page again).
 */
export function UrlSync(p: { onChange: (sp: URLSearchParams) => void; skipFirst?: boolean }) {
  return (
    <Suspense fallback={null}>
      <Watch {...p} />
    </Suspense>
  );
}

/** ?tab=1 → setTab(1). `n` = how many tabs there are. */
export function TabFromUrl({ n, onTab }: { n: number; onTab: (i: number) => void }) {
  return (
    <UrlSync
      onChange={(sp) => {
        const i = Number(sp.get("tab"));
        onTab(Number.isInteger(i) && i >= 0 && i < n ? i : 0);
      }}
    />
  );
}
