"use client";

import Link from "next/link";
import { LEVELS, lessonsForLevel, levelDesc } from "@/lib/vocab";
import { useLang } from "@/lib/i18n";

export default function BelajarIndex() {
  const { t, lang } = useLang();
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-stone-900">{t.belajar.indexTitle}</h1>
        <p className="text-sm text-stone-600">{t.belajar.indexDesc}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {LEVELS.map((lv) => (
          <Link
            key={lv.level}
            href={`/belajar/${lv.level}`}
            className="rounded-2xl border border-red-100 bg-white p-5 shadow-sm hover:border-amber-400 hover:shadow-md"
          >
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-extrabold text-red-700">{lv.title}</span>
              <span className="text-sm font-semibold text-amber-600">
                {lv.count} {t.common.words}
              </span>
            </div>
            <p className="mt-2 text-sm text-stone-600">{levelDesc(lv, lang)}</p>
            <p className="mt-2 text-sm font-medium text-red-700">
              {lessonsForLevel(lv.level).length} {t.belajar.lessons}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
