"use client";

import { signIn } from "next-auth/react";

export default function LoginPage() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-10 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.svg" alt="Logo Nihao Mandarin" className="h-24 w-24" />
      <h1 className="mt-4 text-3xl font-extrabold text-stone-900">Nihao 你好</h1>
      <p className="mt-2 text-stone-600">
        Belajar Bahasa Mandarin HSK 1–6 — 4.991 kata, kamus, flashcard, latihan
        soal, dan latihan pelafalan. Masuk dengan akun Google untuk menyimpan
        progres belajarmu.
      </p>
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
        Masuk dengan Google
      </button>
      <p className="mt-4 text-xs text-stone-400">
        Progres belajar disimpan di akunmu dan tersinkron di semua perangkat.
      </p>
    </div>
  );
}
