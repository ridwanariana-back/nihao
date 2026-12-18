"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useGuest } from "@/lib/guest";
import { LanguageSwitch, useLang } from "@/lib/i18n";

export default function LoginPage() {
  const { t } = useLang();
  const { enterGuest } = useGuest();
  const [guestLoading, setGuestLoading] = useState(false);
  const [guestError, setGuestError] = useState(false);

  function continueAsGuest() {
    if (guestLoading) return;
    setGuestLoading(true);
    setGuestError(false);
    try {
      // Set cookie nihao-guest secara sinkron (document.cookie).
      enterGuest();
    } catch {
      setGuestLoading(false);
      setGuestError(true);
      return;
    }
    // Navigasi penuh (bukan router.push + router.refresh): refresh() yang
    // dipanggil tepat setelah push() membatalkan navigasi klien yang masih
    // berjalan — itulah yang membuat klik pertama macet dengan spinner
    // selamanya (komponen /login tidak pernah ter-unmount, jadi tombol
    // tetap disabled). Full reload selalu dibaca proxy dengan cookie
    // yang baru diset, jadi masuk Beranda dalam <2 detik.
    window.location.assign("/");
    // Pengaman: kalau navigasi entah kenapa tidak terjadi, kembalikan tombol.
    window.setTimeout(() => {
      setGuestLoading(false);
      setGuestError(true);
    }, 3000);
  }

  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-10 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.svg" alt="Logo Nihao Mandarin" className="h-24 w-24" />
      <h1 className="mt-4 text-3xl font-extrabold text-stone-900">Nihao 你好</h1>
      <div className="mt-3">
        <LanguageSwitch />
      </div>
      <p className="mt-4 text-stone-600">{t.login.desc}</p>
      <button
        onClick={() => signIn("google", { callbackUrl: "/" })}
        className="mt-6 flex items-center gap-3 rounded-full bg-white px-6 py-3 font-semibold text-stone-800 shadow-md ring-1 ring-stone-200 hover:bg-stone-50"
      >
        <span className="text-xl font-bold">
          <span className="text-blue-500">G</span>
          <span className="text-red-500">o</span>
          <span className="text-amber-500">o</span>
          <span className="text-blue-500">g</span>
          <span className="text-green-500">l</span>
          <span className="text-red-500">e</span>
        </span>
        {t.login.signInGoogle}
      </button>
      <p className="mt-3 text-xs text-stone-400">{t.login.syncedNote}</p>

      <div className="mt-6 flex w-full items-center gap-3 text-xs text-stone-400">
        <span className="h-px flex-1 bg-stone-200" />
        <span>{t.login.or}</span>
        <span className="h-px flex-1 bg-stone-200" />
      </div>

      <button
        onClick={continueAsGuest}
        disabled={guestLoading}
        className="mt-6 inline-flex items-center gap-2 rounded-full bg-red-700 px-6 py-3 font-semibold text-white shadow-md hover:bg-red-800 disabled:cursor-wait disabled:opacity-60"
      >
        {guestLoading && (
          <span
            className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
            aria-hidden
          />
        )}
        {guestLoading ? t.login.enteringGuest : t.login.continueGuest}
      </button>
      {guestError && (
        <p role="alert" className="mt-3 text-sm font-medium text-red-600">
          {t.login.guestFailed}
        </p>
      )}
      <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-left text-xs leading-relaxed text-stone-600">
        <p>{t.login.guestNote}</p>
        <p className="mt-2">{t.login.guestInvite}</p>
      </div>
    </div>
  );
}
