import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import "@fontsource/hind-siliguri/400.css";
import "@fontsource/hind-siliguri/500.css";
import "@fontsource/hind-siliguri/600.css";
import "@fontsource/hind-siliguri/700.css";
import "@fontsource-variable/anek-bangla";
import "./globals.css";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { Footer } from "@/components/layout/Footer";
import { Header, HeaderShell } from "@/components/layout/Header";
import { StickyTrackBar } from "@/components/layout/StickyTrackBar";
import { ProgressProvider } from "@/components/study/ProgressProvider";
import { themeScript } from "@/components/layout/ThemeToggle";
import { TrackProvider } from "@/components/track/TrackProvider";
import { FALLBACK_TRACKS } from "@/data/tracks-fallback";
import { getSupport, getTracks } from "@/lib/api";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: "ABC Question Bank — চাকরি ও ভর্তি পরীক্ষার প্রস্তুতি",
    template: "%s | ABC Question Bank",
  },
  description:
    "বিসিএস, ব্যাংক, আইটি, শিক্ষক নিয়োগ, সরকারি চাকরি আর বিশ্ববিদ্যালয় ভর্তির বিগত প্রশ্ন, বাংলায় ব্যাখ্যা, মডেল টেস্ট আর লাইভ পরীক্ষা। সম্পূর্ণ ফ্রি।",
  // Search Console › HTML tag: only the code inside content="…"
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION || undefined },
  twitter: { card: "summary_large_image" },
  openGraph: { siteName: SITE.name, locale: "bn_BD", type: "website" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#07111f" },
  ],
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const [list, support] = await Promise.all([getTracks(), getSupport()]);
  const tracks = list ?? FALLBACK_TRACKS;

  return (
    <html lang="bn" suppressHydrationWarning className="h-full antialiased">
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-full flex-col font-sans">
        <TrackProvider tracks={tracks}>
          <AuthProvider>
            <ProgressProvider>
            <Suspense fallback={<HeaderShell />}>
              <Header />
            </Suspense>
            <main className="flex-1">{children}</main>
            <Footer tracks={tracks} support={support} />
            <StickyTrackBar />
            </ProgressProvider>
          </AuthProvider>
        </TrackProvider>
      </body>
    </html>
  );
}
