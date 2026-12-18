import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { cookies } from "next/headers";
import "./globals.css";
import Providers from "@/components/Providers";
import Header from "@/components/Header";
import Mascot from "@/components/Mascot";
import RouteLoader from "@/components/RouteLoader";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const BASE = "https://nihao-mocha.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(BASE),
  title: "Nihao — Learn Mandarin HSK 1–6",
  description:
    "Learn Mandarin HSK 1–6 with 4,991 words, a dictionary, flashcards, practice questions, and pronunciation training. Free, in English and Indonesian.",
  keywords: [
    "learn Mandarin",
    "HSK",
    "HSK 1",
    "HSK 6",
    "Mandarin vocabulary",
    "Mandarin dictionary",
    "learn Chinese",
    "pinyin",
    "Nihao",
    "belajar Mandarin",
  ],
  alternates: {
    canonical: BASE,
    languages: {
      en: BASE,
      id: `${BASE}/?lang=id`,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    alternateLocale: ["id_ID"],
    url: BASE,
    siteName: "Nihao Mandarin",
    title: "Nihao — Learn Mandarin HSK 1–6",
    description:
      "Learn Mandarin HSK 1–6 with 4,991 words, a dictionary, flashcards, practice questions, and pronunciation training.",
    images: [{ url: "/logo.svg", width: 512, height: 512, alt: "Nihao Mandarin logo" }],
  },
  twitter: {
    card: "summary",
    title: "Nihao — Learn Mandarin HSK 1–6",
    description:
      "Learn Mandarin HSK 1–6 with 4,991 words, a dictionary, flashcards, practice questions, and pronunciation training.",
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
      url: BASE,
      inLanguage: ["en", "id"],
      description: "Learn Mandarin HSK 1–6, in English and Indonesian.",
    },
    {
      "@type": "Course",
      name: "Learn Mandarin HSK 1–6",
      description:
        "Self-paced Mandarin course HSK 1–6: 4,991 words, dictionary, flashcards, practice questions, and pronunciation training.",
      provider: { "@type": "Organization", name: "Nihao Mandarin", url: BASE },
      inLanguage: ["en", "id"],
      isAccessibleForFree: true,
    },
  ],
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const cookieStore = await cookies();
  const lang = cookieStore.get("nihao-lang")?.value === "id" ? "id" : "en";

  return (
    <html
      lang={lang}
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-amber-50/60 font-sans text-stone-800">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <Providers initialLang={lang}>
          <RouteLoader />
          <Header />
          <main className="mx-auto w-full max-w-6xl px-4 py-6">{children}</main>
          <footer className="border-t border-red-100 py-6 text-center text-sm text-stone-500">
            Nihao Mandarin — Learn Mandarin HSK 1–6 · 你好
          </footer>
          <Mascot />
        </Providers>
      </body>
    </html>
  );
}
