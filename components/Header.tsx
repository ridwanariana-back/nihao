"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { useProgress } from "@/lib/progress";

const NAV = [
  { href: "/", label: "Beranda" },
  { href: "/kamus", label: "Kamus" },
  { href: "/belajar", label: "Belajar" },
  { href: "/latihan", label: "Latihan" },
  { href: "/pelafalan", label: "Pelafalan" },
  { href: "/profil", label: "Profil" },
];

export default function Header() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { progress } = useProgress();

  const name = progress.displayName || session?.user?.name || "Pembelajar";
  const photo = progress.avatarUrl || session?.user?.image || null;

  return (
    <header className="sticky top-0 z-40 border-b border-red-100 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        <Link href="/" className="flex items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.svg" alt="Logo Nihao Mandarin" className="h-10 w-10" />
          <span className="leading-tight">
            <span className="block text-lg font-extrabold text-red-700">Nihao</span>
            <span className="block text-[11px] tracking-wide text-amber-600">
              Belajar Bahasa Mandarin
            </span>
          </span>
        </Link>
        {session && (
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
                onClick={() => signOut({ callbackUrl: "/login" })}
                className="rounded-full border border-stone-300 px-3 py-1.5 text-sm text-stone-600 hover:border-red-300 hover:text-red-700"
              >
                Keluar
              </button>
            </div>
          </>
        )}
      </div>
    </header>
  );
}
