"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useLang } from "@/lib/i18n";

/**
 * Umpan balik visual saat pindah halaman: progress bar di atas +
 * overlay spinner. Dipicu oleh klik link internal.
 *
 * Perbaikan dari v2: loader HANYA disembunyikan setelah route baru
 * benar-benar tampil (minimal 700 mdtk terlihat). Sebelumnya loader
 * disembunyikan 400 mdtk setelah klik meski navigasi belum selesai,
 * sehingga bar atas nyaris tidak sempat terlihat. Bar juga dibuat
 * jauh lebih mencolok: track 6px + segmen yang meluncur.
 */
export default function RouteLoader() {
  const pathname = usePathname();
  const { t } = useLang();
  const [active, setActive] = useState(false);
  const startedAt = useRef(0);
  const activatedFor = useRef<string | null>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const safetyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      const el = (e.target as HTMLElement).closest?.("a[href]");
      if (!el) return;
      const href = el.getAttribute("href") ?? "";
      if (!href.startsWith("/") || href.startsWith("//")) return;
      if (el.getAttribute("target") === "_blank") return;
      if (href.split("#")[0] === pathname && href.includes("#")) return;
      if (href === pathname) return;
      startedAt.current = Date.now();
      activatedFor.current = pathname;
      setActive(true);
      if (safetyTimer.current) clearTimeout(safetyTimer.current);
      safetyTimer.current = setTimeout(() => setActive(false), 6000);
    }
    // Capture phase: pasti jalan walau handler lain menghentikan propagasi.
    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      if (safetyTimer.current) clearTimeout(safetyTimer.current);
    };
  }, [pathname]);

  useEffect(() => {
    if (!active) return;
    // Navigasi belum selesai (pathname masih yang lama): JANGAN sembunyikan.
    if (activatedFor.current === pathname) return;
    const elapsed = Date.now() - startedAt.current;
    const wait = Math.max(0, 700 - elapsed);
    hideTimer.current = setTimeout(() => setActive(false), wait);
    return () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
  }, [pathname, active]);

  if (!active) return null;

  return (
    <>
      <div
        className="fixed inset-x-0 top-0 z-[100] h-[6px] overflow-hidden bg-red-200/80"
        aria-hidden
      >
        <div className="route-progress-bar h-full w-1/3 rounded-r-full bg-gradient-to-r from-red-600 via-red-500 to-amber-500 shadow-[0_0_10px_rgba(220,38,38,0.8)]" />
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
