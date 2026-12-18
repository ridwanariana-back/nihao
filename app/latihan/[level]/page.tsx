"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import {
  distractors,
  shuffle,
  wordMeaning,
  wordsByLevel,
  type LearnLang,
  type Word,
} from "@/lib/vocab";
import { speak } from "@/lib/speech";
import { useProgress } from "@/lib/progress";
import { fmt, useLang, type Dict } from "@/lib/i18n";

type Mode = "arti" | "pinyin" | "dengar" | "hanzi";

function modeMeta(t: Dict, id: Mode): { title: string; desc: string } {
  if (id === "arti") return { title: t.latihan.modeArti, desc: t.latihan.modeArtiDesc };
  if (id === "pinyin") return { title: t.latihan.modePinyin, desc: t.latihan.modePinyinDesc };
  if (id === "dengar") return { title: t.latihan.modeDengar, desc: t.latihan.modeDengarDesc };
  return { title: t.latihan.modeHanzi, desc: t.latihan.modeHanziDesc };
}

const MODE_IDS: Mode[] = ["arti", "pinyin", "dengar", "hanzi"];

interface Question {
  word: Word;
  prompt: string;
  promptSub?: string;
  options: string[];
  answer: string;
  playOnShow?: boolean;
}

function buildQuestions(mode: Mode, pool: Word[], listenPrompt: string, lang: LearnLang): Question[] {
  const picked = shuffle(pool).slice(0, 10);
  return picked.map((w) => {
    if (mode === "arti") {
      const wrong = distractors(w, 3, pool).map((d) => wordMeaning(d, lang));
      return { word: w, prompt: w.h, options: shuffle([wordMeaning(w, lang), ...wrong]), answer: wordMeaning(w, lang) };
    }
    if (mode === "pinyin") {
      const wrong = distractors(w, 3, pool).map((d) => d.p);
      return { word: w, prompt: w.h, options: shuffle([w.p, ...wrong]), answer: w.p };
    }
    if (mode === "dengar") {
      const wrong = distractors(w, 3, pool).map((d) => d.h);
      return { word: w, prompt: listenPrompt, options: shuffle([w.h, ...wrong]), answer: w.h, playOnShow: true };
    }
    const wrong = distractors(w, 3, pool).map((d) => d.h);
    return { word: w, prompt: wordMeaning(w, lang), promptSub: w.p, options: shuffle([w.h, ...wrong]), answer: w.h };
  });
}

export default function LatihanLevelPage() {
  const params = useParams();
  const level = Number(params.level);
  const { progress, setBestScore } = useProgress();
  const { t, lang } = useLang();
  const [mode, setMode] = useState<Mode | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [qi, setQi] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  // Soal dibangun dalam bahasa aktif saat sesi dimulai — ganti bahasa di
  // tengah sesi berarti kembali ke pilihan mode agar soal dibangun ulang.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMode(null);
    setQuestions([]);
    setQi(0);
    setScore(0);
    setPicked(null);
    setDone(false);
  }, [lang]);

  const pool = useMemo(
    () => (Number.isInteger(level) && level >= 1 && level <= 6 ? wordsByLevel(level) : []),
    [level],
  );

  const current = questions[qi];

  useEffect(() => {
    if (current?.playOnShow) {
      const timer = setTimeout(() => speak(current.word.h), 400);
      return () => clearTimeout(timer);
    }
  }, [current]);

  if (!Number.isInteger(level) || pool.length === 0) notFound();

  const bestKey = mode ? `${level}-${mode}` : "";
  const best = mode ? progress.bestScores[bestKey] ?? 0 : 0;

  function start(m: Mode) {
    setMode(m);
    setQuestions(buildQuestions(m, pool, t.latihan.listenPrompt, lang));
    setQi(0);
    setScore(0);
    setPicked(null);
    setDone(false);
  }

  function answer(choice: string) {
    if (picked !== null || !current) return;
    const correct = choice === current.answer;
    setPicked(choice);
    if (correct) setScore((s) => s + 1);
  }

  function next() {
    if (qi + 1 >= questions.length) {
      setDone(true);
    } else {
      setQi(qi + 1);
      setPicked(null);
    }
  }

  // Simpan skor terbaik saat sesi selesai (efek terpisah agar nilai score final)
  useEffect(() => {
    if (done && mode) setBestScore(`${level}-${mode}`, score);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  if (!mode) {
    return (
      <div className="space-y-5">
        <div>
          <Link href="/latihan" className="text-sm text-red-700 hover:underline">
            {t.common.allLevels}
          </Link>
          <h1 className="mt-1 text-2xl font-extrabold text-stone-900">
            {fmt(t.latihan.levelTitle, { level })}
          </h1>
          <p className="text-sm text-stone-600">{t.latihan.perSession}</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {MODE_IDS.map((id) => {
            const m = modeMeta(t, id);
            const b = progress.bestScores[`${level}-${id}`];
            return (
              <button
                key={id}
                onClick={() => start(id)}
                className="rounded-2xl border border-red-100 bg-white p-5 text-left shadow-sm hover:border-amber-400 hover:shadow-md"
              >
                <div className="text-lg font-bold text-stone-900">{m.title}</div>
                <p className="mt-1 text-sm text-stone-600">{m.desc}</p>
                <p className="mt-2 text-sm text-amber-700">
                  {b !== undefined
                    ? fmt(t.latihan.bestScore, { s: b })
                    : t.latihan.noBest}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (done) {
    return (
      <div className="mx-auto max-w-2xl space-y-5 text-center">
        <h1 className="text-2xl font-extrabold text-stone-900">
          {fmt(t.latihan.finalScore, { score, total: questions.length })}
        </h1>
        <p className="text-stone-600">
          {score === questions.length
            ? t.latihan.perfect
            : score >= 7
              ? t.latihan.great
              : t.latihan.keepPracticing}
        </p>
        <p className="text-sm text-amber-700">
          {fmt(t.latihan.bestScoreLine, {
            mode: modeMeta(t, mode).title,
            level,
            s: Math.max(best, score),
          })}
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            onClick={() => start(mode)}
            className="rounded-full bg-red-700 px-5 py-2.5 font-semibold text-white hover:bg-red-800"
          >
            {t.latihan.repeatSession}
          </button>
          <button
            onClick={() => { setMode(null); setDone(false); }}
            className="rounded-full bg-white px-5 py-2.5 font-semibold text-red-700 ring-1 ring-red-300"
          >
            {t.latihan.changeType}
          </button>
        </div>
      </div>
    );
  }

  if (!current) return <p className="text-stone-500">{t.latihan.loadingQuestions}</p>;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <button onClick={() => setMode(null)} className="text-sm text-red-700 hover:underline">
          ← {t.latihan.changeType}
        </button>
        <h1 className="mt-1 text-2xl font-extrabold text-stone-900">
          {modeMeta(t, mode).title} — HSK {level}
        </h1>
        <p className="text-sm text-stone-600">
          {fmt(t.latihan.questionOf, { q: qi + 1, total: questions.length, s: score })}
        </p>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-red-100">
        <div
          className="h-full bg-gradient-to-r from-red-600 to-amber-500"
          style={{ width: `${((qi + 1) / questions.length) * 100}%` }}
        />
      </div>
      <div className="rounded-2xl border border-red-100 bg-white p-6 text-center">
        {mode === "dengar" ? (
          <>
            <div className="text-4xl">🔊</div>
            <button
              onClick={() => speak(current.word.h)}
              className="mt-3 rounded-full bg-amber-100 px-5 py-2 font-semibold text-amber-800 hover:bg-amber-200"
            >
              {t.latihan.listenAgain}
            </button>
            <p className="mt-3 text-sm text-stone-500">{t.latihan.whatHeard}</p>
          </>
        ) : (
          <>
            <div className="text-5xl font-bold">{current.prompt}</div>
            {current.promptSub && <div className="mt-1 text-lg text-red-700">{current.promptSub}</div>}
            {mode === "arti" && (
              <button
                onClick={() => speak(current.word.h)}
                className="mt-3 rounded-full bg-amber-100 px-4 py-1.5 text-sm font-medium text-amber-800 hover:bg-amber-200"
              >
                🔊 {t.kamus.listen}
              </button>
            )}
            <p className="mt-3 text-sm text-stone-500">
              {mode === "arti" && t.latihan.whatMeans}
              {mode === "pinyin" && t.latihan.whichPinyin}
              {mode === "hanzi" && t.latihan.whichHanzi}
            </p>
          </>
        )}
        <div className="mt-5 grid gap-2">
          {current.options.map((opt) => {
            const isCorrect = opt === current.answer;
            const isPicked = picked === opt;
            return (
              <button
                key={opt}
                disabled={picked !== null}
                onClick={() => answer(opt)}
                className={`rounded-xl border px-4 py-3 text-left font-medium ${
                  picked === null
                    ? "border-stone-300 hover:border-red-400 hover:bg-red-50"
                    : isCorrect
                      ? "border-green-500 bg-green-50 text-green-800"
                      : isPicked
                        ? "border-red-500 bg-red-50 text-red-800"
                        : "border-stone-200 text-stone-400"
                }`}
              >
                {opt}
                {picked !== null && isCorrect && mode === "arti" && (
                  <span className="ml-2 text-xs text-green-600">({current.word.p})</span>
                )}
              </button>
            );
          })}
        </div>
        {picked !== null && (
          <div className="mt-4">
            {mode !== "arti" && (
              <p className="text-sm text-stone-600">
                {fmt(t.latihan.correctAnswer, {
                  h: current.word.h,
                  p: current.word.p,
                  m: wordMeaning(current.word, lang),
                })}
              </p>
            )}
            <button
              onClick={next}
              className="mt-3 rounded-full bg-red-700 px-6 py-2.5 font-semibold text-white hover:bg-red-800"
            >
              {qi + 1 >= questions.length ? t.latihan.viewScore : t.latihan.nextQuestion}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
