"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { useProgress } from "@/lib/progress";
import { useGuest } from "@/lib/guest";
import { fmt, useLang } from "@/lib/i18n";

/**
 * Hong — maskot panda merah Nihao (gambar kiriman salbi, 2026-12-20).
 * GIF animasi: panda merah memegang bendera merah "nihao" yang berkibar.
 * PNG statis dipakai sebagai fallback kalau GIF gagal dimuat.
 * Keduanya di Vercel Blob publik (store nihao-word-images).
 * GIF-nya sendiri sudah beranimasi, jadi animasi CSS melambai lama
 * tidak dipakai lagi — hanya gerakan naik-turun lembut (mascot-bob).
 * Diklik: bubble panduan sesuai halaman (dwibahasa, menyapa nama login).
 */
const MASCOT_GIF_URL =
  "https://cgih8geqr4clocv6.public.blob.vercel-storage.com/mascot/red-panda-nihao.gif";
const MASCOT_PNG_URL =
  "https://cgih8geqr4clocv6.public.blob.vercel-storage.com/mascot/red-panda-nihao.png";

export default function Mascot() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { progress } = useProgress();
  const { isGuest, guestMode, guestName } = useGuest();
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const [imgSrc, setImgSrc] = useState(MASCOT_GIF_URL);

  // Bubble HARUS tertutup saat sampai di halaman login (mis. setelah
  // logout) — sebelumnya bubble tetap terbuka karena komponen Mascot
  // hidup di layout dan tidak ter-unmount saat pindah halaman.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (pathname === "/login") setOpen(false);
  }, [pathname]);

  // Header mengirim event ini saat tombol Keluar diklik.
  useEffect(() => {
    const close = () => setOpen(false);
    window.addEventListener("nihao:logout", close);
    return () => window.removeEventListener("nihao:logout", close);
  }, []);

  // Tamu menang (temuan B): flag mode tamu aktif -> sapa sebagai tamu,
  // jangan pakai nama Google walau sesinya kebetulan masih hidup.
  const guestWins = isGuest && guestMode;
  const name = guestWins
    ? progress.displayName || guestName || t.nav.guest
    : progress.displayName ||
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
        className="relative h-20 w-20 overflow-hidden rounded-full bg-white shadow-lg ring-2 ring-amber-400 transition hover:scale-105 hover:shadow-xl sm:h-24 sm:w-24"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imgSrc}
          onError={() => {
            if (imgSrc !== MASCOT_PNG_URL) setImgSrc(MASCOT_PNG_URL);
          }}
          alt="Hong, the red panda mascot"
          className="mascot-bob h-full w-full rounded-full object-cover"
        />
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
