"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useLang } from "@/lib/i18n";

/**
 * Umpan balik visual saat pindah halaman: progress bar di atas +
 * overlay spinner. Dipicu oleh klik link internal.
 *
 * Perbaikan visibilitas v2.1 (tes live 2026-12-18 07:55–07:58):
 * bar atas TIDAK terlihat — hanya spinner "Loading…" tengah (itu dari
 * app/loading.tsx, bukan dari komponen ini). Penyebab: bar lama
 * disembunyikan 700 ms DIHITUNG SEJAK KLIK, jadi saat navigasi
 * client-side selesai hampir instan, bar hilang sebelum sempat
 * difoto; track-nya pun pucat (bg-red-200/80). Sekarang:
 *  1. Bar DITAHAN minimal 1000 ms DIHITUNG SEJAK PATHNAME BERUBAH
 *     (bukan sejak klik) — jadi bar pasti masih tampil 1 detik penuh
 *     DI HALAMAN BARU, bukan menghilang bersamaan dengan navigasi.
 *  2. Track dibuat kontras penuh: latar merah solid + segmen kuning
 *     emas lebar yang meluncur — mustahil terlewat di screenshot.
 *  3. Fallback: kalau pathname berubah tanpa klik link yang tertangkap
 *     (mis. navigasi programatik), bar tetap tampil 1000 ms.
 */
export default function RouteLoader() {
  const pathname = usePathname();
  const { t } = useLang();
  const [active, setActive] = useState(false);
  const startedAt = useRef(0);
  const prevPathname = useRef<string | null>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const safetyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function show() {
    startedAt.current = Date.now();
    setActive(true);
    if (safetyTimer.current) clearTimeout(safetyTimer.current);
    safetyTimer.current = setTimeout(() => setActive(false), 6000);
  }

  // Picu saat klik link internal (capture phase: pasti jalan walau
  // handler lain menghentikan propagasi).
  useEffect(() => {
    function onClick(e: MouseEvent) {
      const el = (e.target as HTMLElement).closest?.("a[href]");
      if (!el) return;
      const href = el.getAttribute("href") ?? "";
      if (!href.startsWith("/") || href.startsWith("//")) return;
      if (el.getAttribute("target") === "_blank") return;
      if (href.split("#")[0] === pathname && href.includes("#")) return;
      if (href === pathname) return;
      show();
    }
    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      if (safetyTimer.current) clearTimeout(safetyTimer.current);
    };
  }, [pathname]);

  // Pathname berubah = route baru tampil. Tahan bar minimal 1000 ms
  // SEJAK SAAT INI, apa pun lamanya navigasi sebelum itu. Ini juga
  // menangkap navigasi yang tidak diawali klik link.
  useEffect(() => {
    if (prevPathname.current === null) {
      prevPathname.current = pathname;
      return;
    }
    if (prevPathname.current === pathname) return;
    prevPathname.current = pathname;
    if (!active) {
      // Navigasi tanpa klik yang tertangkap — tetap tampilkan bar.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      show();
    }
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setActive(false), 1000);
    return () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  if (!active) return null;

  return (
    <>
      <div
        data-testid="route-progress"
        className="fixed inset-x-0 top-0 z-[100] h-[6px] overflow-hidden bg-red-600"
        aria-hidden
      >
        <div className="route-progress-bar h-full w-1/2 bg-gradient-to-r from-amber-300 via-amber-400 to-amber-500 shadow-[0_0_12px_rgba(245,158,11,0.9)]" />
      </div>
      <div className="fixed inset-0 z-[95] flex items-start justify-center bg-white/30 pt-24 backdrop-blur-[1px]">
        <div className="flex items-center gap-3 rounded-full bg-white px-5 py-3 shadow-lg ring-1 ring-red-100">
          <span
            className="h-5 w-5 animate-spin rounded-full border-[3px] border-red-200 border-t-red-700"
            aria-hidden
          />
          <span className="text-sm font-semibold text-stone-700">
            {t.loader.loading}
          </span>
        </div>
      </div>
    </>
  );
}
