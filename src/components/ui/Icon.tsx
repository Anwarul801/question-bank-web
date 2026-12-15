// Small stroke icon set (24×24). Keeps the bundle free of an icon library.
const PATHS = {
  book: "M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z",
  file: "M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM14 3v6h6",
  clock: "M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z",
  live: "M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14M12 12h.01",
  bell: "M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21h4",
  audio: "M11 5 6 9H2v6h4l5 4V5zM15.5 8.5a5 5 0 0 1 0 7",
  audioFull: "M11 5 6 9H2v6h4l5 4V5zM15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14",
  redo: "M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5",
  bookmark: "M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z",
  pen: "M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z",
  grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  check: "M5 12l5 5L20 7",
  arrow: "M5 12h14M13 6l6 6-6 6",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-3.5-3.5",
  moon: "M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z",
  sun: "M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4",
  download: "M12 3v12M7 10l5 5 5-5M5 21h14",
  target: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
  job: "M3 8h18v12H3zM8 8V5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v3M3 13h18",
  grad: "M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5",
  computer: "M3 4h18v12H3zM8 20h8M12 16v4",
  flag: "M4 21V4M4 4h12l-2 4 2 4H4",
  bank: "M3 10l9-6 9 6M5 10v8M9 10v8M15 10v8M19 10v8M3 20h18",
  bank2: "M4 21V5l8-3v19M12 8h8v13M8 9h.01M8 13h.01M8 17h.01M16 12h.01M16 16h.01",
  gov: "M3 21h18M5 21V10M19 21V10M9 21v-6h6v6M2 10l10-7 10 7z",
  teacher: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",
  office: "M4 21V3h10v18M14 9h6v12M8 7h2M8 11h2M8 15h2",
  scales: "M12 3v18M5 7h14M5 7l-3 7a3 3 0 0 0 6 0zM19 7l-3 7a3 3 0 0 0 6 0zM8 21h8",
  open: "M2 5h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H2zM22 5h-7a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h8z",
  menu: "M4 7h16M4 12h16M4 17h16",
  chevron: "M6 9l6 6 6-6",
  chevLeft: "M15 6l-6 6 6 6",
  chevRight: "M9 6l6 6-6 6",
  close: "M18 6 6 18M6 6l12 12",
} as const;

export type IconName = keyof typeof PATHS;

/** Map the API's Remix icon names (tracks.icon) to ours. */
const REMIX: Record<string, IconName> = {
  "ri-computer-line": "computer",
  "ri-flag-line": "flag",
  "ri-bank-line": "bank",
  "ri-building-2-line": "bank2",
  "ri-government-line": "gov",
  "ri-book-read-line": "book",
  "ri-user-star-line": "teacher",
  "ri-building-line": "office",
  "ri-scales-3-line": "scales",
  "ri-graduation-cap-line": "grad",
  "ri-book-open-line": "open",
};

export function iconFromRemix(remix?: string | null): IconName {
  return (remix && REMIX[remix]) || "grid";
}

export function Icon({
  name,
  size = 20,
  stroke = 2,
  className,
}: {
  name: IconName;
  size?: number;
  stroke?: number;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}

export function PlayIcon({ size = 20 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M4 3.5v17l9-8.5z" />
      <path d="M14.5 13.4 17 16l-10 5.3z" opacity=".8" />
      <path d="M14.5 10.6 17 8 7 2.7z" opacity=".8" />
      <path d="M18 9l3 2a1.2 1.2 0 0 1 0 2l-3 2-2.6-3z" opacity=".6" />
    </svg>
  );
}

const TONES = [
  "bg-[#E7F0F9] text-[#124E84]",
  "bg-[#FDEBEE] text-[#D01A3A]",
  "bg-[#E6F6ED] text-[#0F7A3D]",
  "bg-[#FFF4DB] text-[#8A5A00]",
  "bg-[#EEE9FB] text-[#5B3FB0]",
  "bg-[#E3F4F6] text-[#0E6A78]",
];

/** Coloured rounded square used for icons and short labels. */
export function tone(i: number) {
  return TONES[i % TONES.length];
}
