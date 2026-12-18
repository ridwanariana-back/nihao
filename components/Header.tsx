"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { useProgress } from "@/lib/progress";
import { useGuest } from "@/lib/guest";
import { LanguageSwitch, useLang } from "@/lib/i18n";

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = useSession();
  const { progress } = useProgress();
  const { isGuest, guestName, exitGuest } = useGuest();
  const { t } = useLang();
  const [loggingOut, setLoggingOut] = useState(false);

  const signedIn = !!session || isGuest;
  const name =
    progress.displayName ||
    session?.user?.name ||
    (isGuest ? guestName || t.nav.guest : "") ||
    t.nav.guest;
  const photo = progress.avatarUrl || session?.user?.image || null;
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
    setLoggingOut(true);
    try {
      if (isGuest && !session) {
        exitGuest();
        router.push("/login");
        router.refresh();
      } else {
        await signOut({ callbackUrl: "/login" });
      }
    } finally {
      // signOut me-redirect; kalau redirect gagal, tombol kembali aktif
      // setelah jeda singkat agar tidak terkunci selamanya.
      setTimeout(() => setLoggingOut(false), 4000);
    }
  }

  return (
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
  );
}
