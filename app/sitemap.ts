import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://nihao-mocha.vercel.app";
  const pages = ["/", "/kamus", "/belajar", "/latihan", "/pelafalan", "/profil", "/login"];
  return pages.map((p) => ({
    url: `${base}${p}`,
    lastModified: new Date(),
    changeFrequency: "weekly",
    priority: p === "/" ? 1 : 0.8,
  }));
}
