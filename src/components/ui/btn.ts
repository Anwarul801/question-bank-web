// Button classes. Not in kit.tsx: that is a client module, and a server page reading a plain object from it gets nothing.
export const btn = {
  primary: "inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-red px-4.5 font-semibold text-white hover:text-white disabled:opacity-60",
  navy: "inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-navy px-4.5 font-semibold text-surface hover:text-surface disabled:opacity-60",
  ghost: "inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 font-semibold disabled:opacity-60",
  outline: "inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-navy px-4 font-semibold text-navy disabled:opacity-60",
};
