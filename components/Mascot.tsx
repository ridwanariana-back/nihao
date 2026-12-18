"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { useProgress } from "@/lib/progress";
import { useGuest } from "@/lib/guest";
import { fmt, useLang } from "@/lib/i18n";

/**
 * Hong — maskot panda merah Nihao (SVG buatan sendiri, merah-emas).
 * Diam: melambaikan tangan berkala. Diklik: bubble panduan sesuai halaman.
 */
export function MascotSvg({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 120"
      className={className}
      role="img"
      aria-label="Hong, the red panda mascot"
    >
      {/* ekor */}
      <path
        d="M14 92 Q2 78 12 62 Q22 50 30 62 Q36 72 26 84 Q18 94 14 92 Z"
        fill="#B45309"
      />
      <path
        d="M16 86 Q10 76 16 66"
        fill="none"
        stroke="#FDE68A"
        strokeWidth="5"
        strokeLinecap="round"
      />
      {/* badan */}
      <ellipse cx="60" cy="98" rx="30" ry="18" fill="#C2410C" />
      <ellipse cx="60" cy="100" rx="18" ry="11" fill="#FDE68A" opacity="0.85" />
      {/* lengan kiri (diam) */}
      <ellipse cx="30" cy="92" rx="8" ry="12" fill="#C2410C" transform="rotate(20 30 92)" />
      {/* lengan kanan (melambai) */}
      <g className="mascot-wave-arm">
        <ellipse cx="92" cy="86" rx="8" ry="13" fill="#C2410C" transform="rotate(-18 92 86)" />
        <circle cx="97" cy="72" r="7" fill="#FDE68A" />
        <circle cx="94" cy="68" r="1.6" fill="#92400E" />
        <circle cx="99" cy="67" r="1.6" fill="#92400E" />
        <circle cx="96" cy="71" r="1.6" fill="#92400E" />
      </g>
      {/* telinga */}
      <path d="M32 34 Q26 12 44 20 Q50 34 40 40 Z" fill="#9A3412" />
      <path d="M34 32 Q31 20 42 24 Q45 32 39 36 Z" fill="#FDE68A" />
      <path d="M88 34 Q94 12 76 20 Q70 34 80 40 Z" fill="#9A3412" />
      <path d="M86 32 Q89 20 78 24 Q75 32 81 36 Z" fill="#FDE68A" />
      {/* kepala */}
      <circle cx="60" cy="58" r="34" fill="#DC2626" />
      {/* pipi putih */}
      <ellipse cx="42" cy="66" rx="11" ry="13" fill="#FFF7ED" />
      <ellipse cx="78" cy="66" rx="11" ry="13" fill="#FFF7ED" />
      {/* bercak mata */}
      <ellipse cx="45" cy="54" rx="8" ry="10" fill="#7C2D12" transform="rotate(-12 45 54)" />
      <ellipse cx="75" cy="54" rx="8" ry="10" fill="#7C2D12" transform="rotate(12 75 54)" />
      {/* mata */}
      <circle cx="46" cy="54" r="3.4" fill="#1C1917" />
      <circle cx="74" cy="54" r="3.4" fill="#1C1917" />
      <circle cx="47.2" cy="52.8" r="1.2" fill="#FFFFFF" />
      <circle cx="75.2" cy="52.8" r="1.2" fill="#FFFFFF" />
      {/* hidung + mulut */}
      <ellipse cx="60" cy="68" rx="5" ry="3.6" fill="#451A03" />
      <path
        d="M60 71 Q60 78 53 78 M60 71 Q60 78 67 78"
        fill="none"
        stroke="#451A03"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {/* mahkota emas kecil */}
      <path
        d="M50 26 L55 18 L60 25 L65 18 L70 26 L60 30 Z"
        fill="#F59E0B"
        stroke="#B45309"
        strokeWidth="1"
      />
    </svg>
  );
}

export default function Mascot() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { progress } = useProgress();
  const { isGuest, guestName } = useGuest();
  const { t } = useLang();
  const [open, setOpen] = useState(false);

  const name =
    progress.displayName ||
    session?.user?.name ||
    (isGuest ? guestName || t.nav.guest : "") ||
    t.nav.guest;

  let message: string;
  if (pathname === "/login") message = t.mascot.login;
  else if (pathname === "/") message = fmt(t.mascot.home, { name });
  else if (pathname.startsWith("/kamus")) message = fmt(t.mascot.kamus, { name });
  else if (pathname.startsWith("/belajar")) message = fmt(t.mascot.belajar, { name });
  else if (pathname.startsWith("/latihan")) message = fmt(t.mascot.latihan, { name });
  else if (pathname.startsWith("/pelafalan")) message = fmt(t.mascot.pelafalan, { name });
  else if (pathname.startsWith("/profil")) message = fmt(t.mascot.profil, { name });
  else message = fmt(t.mascot.default, { name });

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2 sm:bottom-5 sm:right-5">
      {open && (
        <div className="relative w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-red-200 bg-white p-4 shadow-xl sm:w-80">
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label={t.mascot.close}
            className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full text-stone-400 hover:bg-stone-100 hover:text-stone-700"
          >
            ✕
          </button>
          <p className="text-sm font-bold text-red-700">
            Hong · {t.mascot.name === "Hong" ? "红熊猫" : t.mascot.name}
          </p>
          <p className="mt-1 pr-4 text-sm leading-relaxed text-stone-700">
            {message}
          </p>
          <span
            aria-hidden
            className="absolute -bottom-2 right-8 h-4 w-4 rotate-45 border-b border-r border-red-200 bg-white"
          />
        </div>
      )}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? t.mascot.close : "Hong — Nihao guide"}
        aria-expanded={open}
        className="relative h-20 w-20 rounded-full bg-white shadow-lg ring-2 ring-amber-400 transition hover:scale-105 hover:shadow-xl sm:h-24 sm:w-24"
      >
        <MascotSvg className="h-full w-full" />
        {!open && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75" />
            <span className="relative inline-flex h-4 w-4 rounded-full border-2 border-white bg-red-600" />
          </span>
        )}
      </button>
    </div>
  );
}
