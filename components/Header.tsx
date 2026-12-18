"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { useProgress } from "@/lib/progress";
import { useGuest } from "@/lib/guest";
import { isGoogleSessionAlive, signOutVerified } from "@/lib/auth-client";
import { LanguageSwitch, useLang } from "@/lib/i18n";

export default function Header() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { progress } = useProgress();
  const { isGuest, guestMode, guestName, exitGuest } = useGuest();
  const { t } = useLang();
  const [loggingOut, setLoggingOut] = useState(false);

  const signedIn = !!session || isGuest;
  // Tamu menang (temuan B): kalau flag mode tamu aktif, jangan tampilkan
  // nama/foto Google walau sesi Google kebetulan masih hidup.
  const guestWins = isGuest && guestMode;
  const name = guestWins
    ? progress.displayName || guestName || t.nav.guest
    : progress.displayName ||
      session?.user?.name ||
      (isGuest ? guestName || t.nav.guest : "") ||
      t.nav.guest;
  const photo = guestWins
    ? progress.avatarUrl || null
    : progress.avatarUrl || session?.user?.image || null;
  const isLoginPage = pathname === "/login";

  const NAV = [
    { href: "/", label: t.nav.home },
    { href: "/kamus", label: t.nav.dictionary },
    { href: "/belajar", label: t.nav.learn },
    { href: "/latihan", label: t.nav.practice },
    { href: "/pelafalan", label: t.nav.pronunciation },
    { href: "/profil", label: t.nav.profile },
  ];

  async function handleLogout() {
    if (loggingOut) return;
    // PENTING (perbaikan visibilitas v2.1): overlay "Logging out..." HARUS
    // sempat TERLIHAT manusia. Tes live 2026-12-18 menunjukkan overlay
    // tidak pernah terlihat karena signOut() selesai dalam puluhan ms lalu
    // redirect langsung menelan overlay sebelum sempat ter-paint. Karena
    // itu redirect DITAHAN sampai overlay tampil minimal 1100 ms.
    const startedAt = Date.now();
    setLoggingOut(true);
    // Tutup bubble maskot segera (Mascot mendengarkan event ini, dan juga
    // menutup sendiri saat pathname menjadi /login).
    window.dispatchEvent(new CustomEvent("nihao:logout"));
    // Pengaman: apa pun yang terjadi, paksa pindah ke /login < 15 detik —
    // jangan pernah menggantung di header tanpa tombol seperti sebelumnya.
    // (Diperpanjang dari 3,5 detik karena logout terverifikasi butuh waktu
    // untuk mengulang signOut + memeriksa sesi; 1100 ms di bawah tetap
    // MINIMUM tampilnya overlay, bukan batas proses logout.)
    const force = window.setTimeout(() => {
      window.location.assign("/login");
    }, 15000);
    try {
      // Hapus sesi tamu dulu: exitGuest() membuat signedIn=false sehingga
      // blok nav + tombol Keluar ikut ter-unmount — karena itulah spinner
      // "Logging out..." tidak pernah terlihat. Overlay di bawah ini
      // dirender DI LUAR blok signedIn, jadi tetap tampil sampai redirect.
      // exitGuest() juga menghapus flag mode tamu (nihao-guest-mode).
      exitGuest();
      if (session) {
        // LOGOUT TERVERIFIKASI (temuan B): JANGAN redirect sebelum
        // /api/auth/session terkonfirmasi kosong. signOut lama memakai
        // Promise.race 3 detik — kalau POST signout lambat (cold start),
        // race + navigasi membatalkan fetch sebelum server memprosesnya
        // dan cookie sesi Google tetap hidup. signOutVerified mengulang
        // signOut (maks 3x, 8 detik/percobaan) sampai sesi hilang.
        const verified = await signOutVerified();
        if (!verified) {
          // Semua percobaan gagal dan sesi MASIH terkonfirmasi hidup:
          // jangan redirect sementara sesi hidup — lapis flag tamu di
          // login akan melindungi pilihan Guest berikutnya, tapi di sini
          // kita beri satu kesempatan terakhir sebelum menyerah ke
          // force-timeout di atas (yang tetap mengarahkan ke /login
          // supaya pengguna tidak terjebak selamanya).
          const alive = await isGoogleSessionAlive();
          if (alive) {
            await signOutVerified({ attempts: 1, perAttemptMs: 8000 });
          }
        }
      }
    } catch {
      // Abaikan — tetap paksa redirect di finally.
    } finally {
      // TAHAN overlay sampai minimal 1100 ms sejak klik, walau signOut
      // sudah selesai jauh lebih cepat. Total sampai /login ~1,1–1,5 detik
      // bila signOut cepat; lebih lama bila signOut perlu diulang.
      const wait = Math.max(0, 1100 - (Date.now() - startedAt));
      if (wait > 0) {
        await new Promise((resolve) => setTimeout(resolve, wait));
      }
      window.clearTimeout(force);
      // Navigasi penuh, bukan router.push + router.refresh: refresh()
      // tepat setelah push() bisa membatalkan navigasi klien (penyebab
      // yang sama dengan macetnya klik pertama "Continue as Guest").
      window.location.assign("/login");
    }
  }

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-red-100 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
          <Link href="/" className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.svg" alt="Logo Nihao Mandarin" className="h-10 w-10" />
            <span className="leading-tight">
              <span className="block text-lg font-extrabold text-red-700">Nihao</span>
              <span className="block text-[11px] tracking-wide text-amber-600">
                {t.home.heroTitle.replace("Nihao — ", "")}
              </span>
            </span>
          </Link>
          <div className="ml-auto flex items-center gap-2 sm:ml-0">
            <LanguageSwitch compact />
          </div>
          {signedIn && !isLoginPage && (
            <>
              <nav className="order-3 flex w-full flex-wrap gap-1 sm:order-none sm:w-auto sm:flex-1 sm:justify-center">
                {NAV.map((item) => {
                  const active =
                    item.href === "/"
                      ? pathname === "/"
                      : pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`rounded-full px-3 py-1.5 text-sm font-medium ${
                        active
                          ? "bg-red-700 text-white"
                          : "text-stone-700 hover:bg-red-50 hover:text-red-700"
                      }`}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
              <div className="ml-auto flex items-center gap-2">
                <Link href="/profil" className="flex items-center gap-2">
                  {photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={photo}
                      alt={name}
                      className="h-9 w-9 rounded-full object-cover ring-2 ring-amber-400"
                    />
                  ) : (
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-red-700 text-sm font-bold text-white ring-2 ring-amber-400">
                      {name.charAt(0).toUpperCase()}
                    </span>
                  )}
                  <span className="hidden max-w-32 truncate text-sm font-medium text-stone-700 md:block">
                    {name}
                  </span>
                </Link>
                <button
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="inline-flex items-center gap-2 rounded-full border border-stone-300 px-3 py-1.5 text-sm text-stone-600 hover:border-red-300 hover:text-red-700 disabled:cursor-wait disabled:opacity-60"
                >
                  {loggingOut && (
                    <span
                      className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-stone-300 border-t-red-700"
                      aria-hidden
                    />
                  )}
                  {loggingOut ? t.nav.loggingOut : t.nav.logout}
                </button>
              </div>
            </>
          )}
        </div>
      </header>
      {/* Overlay logout: dirender di luar blok signedIn agar TETAP terlihat
          (spinner + teks) walau tombol Keluar sudah ter-unmount, sampai
          redirect ke /login selesai. */}
      {loggingOut && (
        <div
          data-testid="logout-overlay"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-white/80 backdrop-blur-sm"
          role="status"
          aria-live="polite"
        >
          <div className="flex items-center gap-3 rounded-full bg-white px-6 py-4 shadow-xl ring-1 ring-red-100">
            <span
              className="h-5 w-5 animate-spin rounded-full border-[3px] border-red-200 border-t-red-700"
              aria-hidden
            />
            <span className="text-sm font-semibold text-stone-700">
              {t.nav.loggingOut}
            </span>
          </div>
        </div>
      )}
    </>
  );
}
