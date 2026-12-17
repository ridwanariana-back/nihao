"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import { distractors, lessonsForLevel, shuffle, type Word } from "@/lib/vocab";
import { SpeakButton, WordImage } from "@/components/WordCard";
import { useProgress } from "@/lib/progress";

export default function LessonPage() {
  const params = useParams();
  const level = Number(params.level);
  const lessonNo = Number(params.lesson);
  const { progress, toggleMemorized, markLessonDone, setLastPosition } = useProgress();

  const lessons = useMemo(
    () => (Number.isInteger(level) && level >= 1 && level <= 6 ? lessonsForLevel(level) : []),
    [level],
  );
  const words = lessons[lessonNo - 1] ?? [];

  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [finished, setFinished] = useState(false);
  const [quiz, setQuiz] = useState<null | {
    questions: { word: Word; options: string[] }[];
    qi: number;
    score: number;
    picked: string | null;
  }>(null);

  useEffect(() => {
    if (words.length) setLastPosition({ level, lesson: lessonNo, index: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level, lessonNo]);

  if (!Number.isInteger(level) || !Number.isInteger(lessonNo) || words.length === 0) {
    notFound();
  }

  const word = words[Math.min(index, words.length - 1)];
  const memorized = progress.memorized.includes(word.h);
  const lessonKey = `${level}-${lessonNo}`;
  const lessonDone = progress.lessonsDone.includes(lessonKey);

  function goTo(i: number) {
    const next = Math.max(0, Math.min(words.length - 1, i));
    setIndex(next);
    setFlipped(false);
    setLastPosition({ level, lesson: lessonNo, index: next });
    if (next === words.length - 1) {
      // selesai saat mencapai kata terakhir
    }
  }

  function finishLesson() {
    markLessonDone(level, lessonNo);
    setFinished(true);
  }

  function startQuiz() {
    const picked = shuffle(words).slice(0, 5);
    const questions = picked.map((w) => {
      const wrong = distractors(w, 3, words.length > 4 ? words : words).map((d) => d.m);
      return { word: w, options: shuffle([w.m, ...wrong]) };
    });
    setQuiz({ questions, qi: 0, score: 0, picked: null });
  }

  function answerQuiz(choice: string) {
    if (!quiz || quiz.picked !== null) return;
    const correct = choice === quiz.questions[quiz.qi].word.m;
    setQuiz({ ...quiz, picked: choice, score: quiz.score + (correct ? 1 : 0) });
  }

  function nextQuiz() {
    if (!quiz) return;
    if (quiz.qi + 1 >= quiz.questions.length) {
      setQuiz({ ...quiz, qi: quiz.qi + 1 });
    } else {
      setQuiz({ ...quiz, qi: quiz.qi + 1, picked: null });
    }
  }

  // --- Tampilan kuis ---
  if (quiz && quiz.qi < quiz.questions.length) {
    const q = quiz.questions[quiz.qi];
    return (
      <div className="mx-auto max-w-2xl space-y-5">
        <Link href={`/belajar/${level}`} className="text-sm text-red-700 hover:underline">
          ← Pelajaran {lessonNo} · HSK {level}
        </Link>
        <h1 className="text-2xl font-extrabold text-stone-900">
          Kuis singkat — soal {quiz.qi + 1} dari {quiz.questions.length}
        </h1>
        <div className="rounded-2xl border border-red-100 bg-white p-6 text-center">
          <div className="text-5xl font-bold">{q.word.h}</div>
          <div className="mt-1 text-lg text-red-700">{q.word.p}</div>
          <p className="mt-2 text-sm text-stone-500">Apa arti kata ini?</p>
          <div className="mt-5 grid gap-2">
            {q.options.map((opt) => {
              const isCorrect = opt === q.word.m;
              const isPicked = quiz.picked === opt;
              return (
                <button
                  key={opt}
                  disabled={quiz.picked !== null}
                  onClick={() => answerQuiz(opt)}
                  className={`rounded-xl border px-4 py-3 text-left font-medium ${
                    quiz.picked === null
                      ? "border-stone-300 hover:border-red-400 hover:bg-red-50"
                      : isCorrect
                        ? "border-green-500 bg-green-50 text-green-800"
                        : isPicked
                          ? "border-red-500 bg-red-50 text-red-800"
                          : "border-stone-200 text-stone-400"
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
          {quiz.picked !== null && (
            <button
              onClick={nextQuiz}
              className="mt-5 rounded-full bg-red-700 px-6 py-2.5 font-semibold text-white hover:bg-red-800"
            >
              {quiz.qi + 1 >= quiz.questions.length ? "Lihat skor" : "Soal berikutnya →"}
            </button>
          )}
        </div>
      </div>
    );
  }

  if (quiz && quiz.qi >= quiz.questions.length) {
    return (
      <div className="mx-auto max-w-2xl space-y-5 text-center">
        <h1 className="text-2xl font-extrabold text-stone-900">Skor kuis: {quiz.score} / {quiz.questions.length}</h1>
        <p className="text-stone-600">
          {quiz.score === quiz.questions.length
            ? "Sempurna! Semua kata di pelajaran ini sudah kamu kuasai. 🎉"
            : quiz.score >= 3
              ? "Bagus! Ulangi lagi flashcard untuk kata yang masih salah."
              : "Tidak apa-apa — ulangi flashcard pelajaran ini lalu coba kuis lagi."}
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            onClick={() => { setQuiz(null); setFinished(false); setIndex(0); setFlipped(false); }}
            className="rounded-full bg-red-700 px-5 py-2.5 font-semibold text-white hover:bg-red-800"
          >
            Ulangi pelajaran
          </button>
          <Link
            href={`/belajar/${level}`}
            className="rounded-full bg-white px-5 py-2.5 font-semibold text-red-700 ring-1 ring-red-300"
          >
            Kembali ke daftar pelajaran
          </Link>
        </div>
      </div>
    );
  }

  // --- Tampilan flashcard ---
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <Link href={`/belajar/${level}`} className="text-sm text-red-700 hover:underline">
          ← HSK {level} · Daftar pelajaran
        </Link>
        <h1 className="mt-1 text-2xl font-extrabold text-stone-900">
          HSK {level} — Pelajaran {lessonNo}
          {lessonDone && (
            <span className="ml-2 rounded-full bg-green-100 px-2 py-0.5 text-xs font-bold text-green-700">
              ✓ Selesai
            </span>
          )}
        </h1>
        <p className="text-sm text-stone-600">Kata ke-{index + 1} dari {words.length}</p>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-red-100">
        <div
          className="h-full bg-gradient-to-r from-red-600 to-amber-500 transition-all"
          style={{ width: `${((index + 1) / words.length) * 100}%` }}
        />
      </div>

      <button
        onClick={() => setFlipped(!flipped)}
        className="block w-full rounded-3xl border border-red-100 bg-white p-6 text-center shadow-sm hover:shadow-md"
      >
        {!flipped ? (
          <>
            <div className="text-7xl font-bold leading-tight text-stone-900">{word.h}</div>
            <p className="mt-4 text-sm text-stone-500">Ketuk kartu untuk melihat pinyin &amp; arti</p>
          </>
        ) : (
          <>
            <div className="text-5xl font-bold text-stone-900">{word.h}</div>
            <div className="mt-2 text-2xl text-red-700">{word.p}</div>
            <div className="mt-1 text-xl text-stone-700">{word.m}</div>
            <div className="mt-4 flex justify-center">
              <WordImage hanzi={word.h} size="lg" />
            </div>
            {word.s && (
              <div className="mx-auto mt-4 max-w-md rounded-xl bg-amber-50 p-3 text-sm">
                <div className="text-base font-medium text-stone-800">{word.s.t}</div>
                <div className="text-red-700">{word.s.p}</div>
                <div className="text-stone-600">{word.s.i}</div>
              </div>
            )}
          </>
        )}
      </button>

      <div className="flex flex-wrap items-center justify-center gap-2" onClick={(e) => e.stopPropagation()}>
        <SpeakButton text={word.h} />
        {word.s && <SpeakButton text={word.s.t} label="Dengarkan kalimat" />}
        <button
          onClick={() => toggleMemorized(word.h)}
          className={`rounded-full px-4 py-1.5 text-sm font-medium ${
            memorized ? "bg-amber-100 text-amber-800 ring-1 ring-amber-400" : "bg-white text-stone-600 ring-1 ring-stone-300"
          }`}
        >
          {memorized ? "★ Hafal" : "☆ Tandai hafal"}
        </button>
      </div>

      <div className="flex items-center justify-between gap-3">
        <button
          disabled={index === 0}
          onClick={() => goTo(index - 1)}
          className="rounded-full bg-white px-5 py-2.5 font-semibold ring-1 ring-stone-300 disabled:opacity-40"
        >
          ← Sebelumnya
        </button>
        {index === words.length - 1 ? (
          <button
            onClick={finishLesson}
            className="rounded-full bg-green-600 px-5 py-2.5 font-semibold text-white hover:bg-green-700"
          >
            ✓ Selesaikan pelajaran
          </button>
        ) : (
          <button
            onClick={() => goTo(index + 1)}
            className="rounded-full bg-red-700 px-5 py-2.5 font-semibold text-white hover:bg-red-800"
          >
            Berikutnya →
          </button>
        )}
      </div>

      {finished && (
        <div className="rounded-2xl border border-green-200 bg-green-50 p-5 text-center">
          <p className="font-bold text-green-800">Pelajaran selesai! 🎉</p>
          <p className="mt-1 text-sm text-stone-600">
            Uji ingatanmu dengan kuis singkat 5 soal dari kata-kata pelajaran ini.
          </p>
          <button
            onClick={startQuiz}
            className="mt-3 rounded-full bg-red-700 px-6 py-2.5 font-semibold text-white hover:bg-red-800"
          >
            Mulai kuis 5 soal
          </button>
        </div>
      )}
    </div>
  );
}
