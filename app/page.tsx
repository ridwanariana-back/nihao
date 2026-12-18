"use client";

import { useMemo } from "react";
import Link from "next/link";
import { LEVELS, VOCAB, levelDesc, levelTarget, wordsByLevel } from "@/lib/vocab";
import { useProgress } from "@/lib/progress";
import { fmt, useLang } from "@/lib/i18n";

export default function Home() {
  const { progress, loaded, isGuestProgress } = useProgress();
  const { t, lang } = useLang();

  const levelOf = useMemo(() => {
    const m = new Map<string, number>();
    for (const w of VOCAB) m.set(w.h, w.l);
    return m;
  }, []);

  const memorizedCount = progress.memorized.length;
  const lessonsDone = progress.lessonsDone.length;
  const bestScores = Object.values(progress.bestScores);
  const bestOverall = bestScores.length ? Math.max(...bestScores) : 0;
  const last = progress.lastPosition;

  return (
    <div className="space-y-8">
      <section className="rounded-3xl bg-gradient-to-br from-red-700 via-red-600 to-amber-600 p-6 text-white sm:p-10">
        <div className="text-5xl font-bold sm:text-6xl">你好</div>
        <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">
          {t.home.heroTitle}
        </h1>
        <p className="mt-2 max-w-2xl text-red-50">{t.home.heroDesc}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          {last ? (
            <Link
              href={`/belajar/${last.level}/${last.lesson}`}
              className="rounded-full bg-white px-5 py-2.5 font-semibold text-red-700 hover:bg-amber-100"
            >
              {fmt(t.home.continueLearning, {
                level: last.level,
                lesson: last.lesson,
              })}
            </Link>
          ) : (
            <Link
              href="/belajar/1/1"
              className="rounded-full bg-white px-5 py-2.5 font-semibold text-red-700 hover:bg-amber-100"
            >
              {t.home.startLearning}
            </Link>
          )}
          <Link
            href="/kamus"
            className="rounded-full border border-white/60 px-5 py-2.5 font-semibold text-white hover:bg-white/10"
          >
            {t.home.openDictionary}
          </Link>
        </div>
      </section>

      {isGuestProgress && (
        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-relaxed text-stone-700">
          <p className="font-bold text-stone-900">
            {lang === "en" ? "Guest mode" : "Mode tamu"}
          </p>
          <p className="mt-1">{t.login.guestNote}</p>
          <Link href="/login" className="mt-2 inline-block font-semibold text-red-700 hover:underline">
            {t.profil.signInToSave} →
          </Link>
        </section>
      )}

      <section>
        <h2 className="text-xl font-bold text-stone-900">{t.home.progressSummary}</h2>
        {loaded ? (
          <>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-red-100 bg-white p-4">
                <div className="text-2xl font-extrabold text-red-700">{memorizedCount}</div>
                <div className="text-sm text-stone-600">{t.home.wordsMemorized}</div>
                <div className="text-xs text-stone-400">
                  {fmt(t.home.ofWords, { total: VOCAB.length.toLocaleString(lang === "id" ? "id-ID" : "en-US") })}
                </div>
              </div>
              <div className="rounded-2xl border border-red-100 bg-white p-4">
                <div className="text-2xl font-extrabold text-red-700">{lessonsDone}</div>
                <div className="text-sm text-stone-600">{t.home.lessonsDone}</div>
              </div>
              <div className="rounded-2xl border border-red-100 bg-white p-4">
                <div className="text-2xl font-extrabold text-red-700">
                  {bestOverall > 0 ? `${bestOverall}/10` : "—"}
                </div>
                <div className="text-sm text-stone-600">{t.home.bestPracticeScore}</div>
              </div>
              <div className="rounded-2xl border border-red-100 bg-white p-4">
                <div className="text-2xl font-extrabold text-red-700">
                  {progress.pronunciationHistory.length}
                </div>
                <div className="text-sm text-stone-600">{t.home.pronunciationSessions}</div>
              </div>
            </div>
            <div className="mt-4 space-y-3">
              {LEVELS.map((lv) => {
                const total = wordsByLevel(lv.level).length;
                const done = progress.memorized.filter(
                  (h) => levelOf.get(h) === lv.level,
                ).length;
                const pct = total ? Math.round((done / total) * 100) : 0;
                return (
                  <div key={lv.level} className="flex items-center gap-3">
                    <span className="w-14 shrink-0 text-sm font-semibold text-stone-700">
                      HSK {lv.level}
                    </span>
                    <div className="h-3 flex-1 overflow-hidden rounded-full bg-red-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-red-600 to-amber-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-24 shrink-0 text-right text-xs text-stone-500">
                      {done}/{total} {t.common.words} · {pct}%
                    </span>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <p className="mt-3 text-sm text-stone-500">{t.home.loadingProgress}</p>
        )}
      </section>

      <section>
        <h2 className="text-xl font-bold text-stone-900">{t.home.chooseLevel}</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {LEVELS.map((lv) => (
            <Link
              key={lv.level}
              href={`/belajar/${lv.level}`}
              className="group rounded-2xl border border-red-100 bg-white p-5 shadow-sm transition hover:border-amber-400 hover:shadow-md"
            >
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-extrabold text-red-700">{lv.title}</span>
                <span className="text-sm font-semibold text-amber-600">
                  {lv.count} {t.common.words}
                </span>
              </div>
              <p className="mt-2 text-sm text-stone-600">{levelDesc(lv, lang)}</p>
              <p className="mt-1 text-sm text-stone-500">
                <span className="font-medium text-stone-700">{t.home.target}</span>{" "}
                {levelTarget(lv, lang)}
              </p>
              <p className="mt-2 text-xs text-stone-400">
                {fmt(t.home.cumulative, {
                  total: lv.cumulative,
                  n: Math.ceil(lv.count / 20),
                })}
              </p>
              <span className="mt-3 inline-block text-sm font-semibold text-red-700 group-hover:underline">
                {t.home.startLearningLink}
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
        <h2 className="text-lg font-bold text-stone-900">{t.home.aboutHsk}</h2>
        <p className="mt-2 text-sm leading-relaxed text-stone-700">
          {t.home.aboutHskText}
        </p>
      </section>
    </div>
  );
}
