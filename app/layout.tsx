import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Providers from "@/components/Providers";
import Header from "@/components/Header";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://nihao-mocha.vercel.app"),
  title: "Nihao — Belajar Bahasa Mandarin HSK 1–6",
  description:
    "Belajar Bahasa Mandarin HSK 1–6 dengan 4.991 kata, kamus, flashcard, latihan soal, dan latihan pelafalan. Gratis, berbahasa Indonesia.",
  keywords: [
    "belajar Mandarin",
    "HSK",
    "HSK 1",
    "HSK 6",
    "kosakata Mandarin",
    "kamus Mandarin",
    "belajar bahasa Mandarin",
    "pinyin",
    "Nihao",
  ],
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: "https://nihao-mocha.vercel.app",
    siteName: "Nihao Mandarin",
    title: "Nihao — Belajar Bahasa Mandarin HSK 1–6",
    description:
      "Belajar Bahasa Mandarin HSK 1–6 dengan 4.991 kata, kamus, flashcard, latihan soal, dan latihan pelafalan.",
    images: [{ url: "/logo.svg", width: 512, height: 512, alt: "Logo Nihao Mandarin" }],
  },
  twitter: {
    card: "summary",
    title: "Nihao — Belajar Bahasa Mandarin HSK 1–6",
    description:
      "Belajar Bahasa Mandarin HSK 1–6 dengan 4.991 kata, kamus, flashcard, latihan soal, dan latihan pelafalan.",
    images: ["/logo.svg"],
  },
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/favicon.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/apple-touch-icon.png" }],
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      name: "Nihao Mandarin",
      url: "https://nihao-mocha.vercel.app",
      inLanguage: "id",
      description: "Belajar Bahasa Mandarin HSK 1–6, berbahasa Indonesia.",
    },
    {
      "@type": "Course",
      name: "Belajar Bahasa Mandarin HSK 1–6",
      description:
        "Kursus mandiri Bahasa Mandarin HSK 1–6: 4.991 kata, kamus, flashcard, latihan soal, dan latihan pelafalan.",
      provider: { "@type": "Organization", name: "Nihao Mandarin", url: "https://nihao-mocha.vercel.app" },
      inLanguage: "id",
      isAccessibleForFree: true,
    },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-amber-50/60 font-sans text-stone-800">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <Providers>
          <Header />
          <main className="mx-auto w-full max-w-6xl px-4 py-6">{children}</main>
          <footer className="border-t border-red-100 py-6 text-center text-sm text-stone-500">
            Nihao Mandarin — Belajar Bahasa Mandarin HSK 1–6 · 你好
          </footer>
        </Providers>
      </body>
    </html>
  );
}
