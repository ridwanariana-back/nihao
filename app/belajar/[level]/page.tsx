"use client";

import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import { LEVELS, lessonsForLevel, levelDesc, levelTarget } from "@/lib/vocab";
import { fmt, useLang } from "@/lib/i18n";

export default function BelajarLevelPage() {
  const params = useParams();
  const { t, lang } = useLang();
  const level = Number(params.level);
  const info = LEVELS.find((l) => l.level === level);
  if (!info || !Number.isInteger(level)) notFound();
  const lessons = lessonsForLevel(level);

  return (
    <div className="space-y-5">
      <div>
        <Link href="/belajar" className="text-sm text-red-700 hover:underline">
          {t.belajar.allLevels}
        </Link>
        <h1 className="mt-1 text-2xl font-extrabold text-stone-900">
          {info.title} — {info.count} {t.common.words}
        </h1>
        <p className="text-sm text-stone-600">
          {levelDesc(info, lang)} {fmt(t.belajar.target, { t: levelTarget(info, lang) })}
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {lessons.map((words, i) => (
          <Link
            key={i}
            href={`/belajar/${level}/${i + 1}`}
            className="rounded-2xl border border-red-100 bg-white p-4 shadow-sm hover:border-amber-400 hover:shadow-md"
          >
            <div className="text-lg font-bold text-stone-900">
              {fmt(t.belajar.lessonTitle, { n: i + 1 })}
            </div>
            <div className="mt-1 text-sm text-stone-600">
              {fmt(t.belajar.wordsCount, {
                n: words.length,
                first: words[0]?.h ?? "",
                last: words[words.length - 1]?.h ?? "",
              })}
            </div>
            <span className="mt-2 inline-block text-sm font-semibold text-red-700">
              {t.belajar.openFlashcards}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
