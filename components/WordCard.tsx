"use client";

import { speak } from "@/lib/speech";
import { sentenceMeaning, wordImage, wordMeaning, type Word } from "@/lib/vocab";
import { useProgress } from "@/lib/progress";
import { fmt, useLang } from "@/lib/i18n";

export function SpeakButton({
  text,
  label,
}: {
  text: string;
  label?: string;
}) {
  const { t } = useLang();
  const shown = label ?? t.kamus.listen;
  return (
    <button
      type="button"
      onClick={() => speak(text)}
      className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-sm font-medium text-amber-800 hover:bg-amber-200"
      aria-label={`${shown}: ${text}`}
    >
      🔊 {shown}
    </button>
  );
}

export function WordImage({ hanzi, size = "md" }: { hanzi: string; size?: "md" | "lg" }) {
  const { t } = useLang();
  const url = wordImage(hanzi);
  const cls = size === "lg" ? "h-48 w-48 text-6xl" : "h-28 w-28 text-4xl";
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt={fmt(t.kamus.illustrationAlt, { hanzi })} className={`${cls} rounded-2xl object-cover`} />;
  }
  return (
    <div
      className={`${cls} flex items-center justify-center rounded-2xl bg-gradient-to-br from-red-100 via-amber-50 to-red-200 text-red-700/70`}
      aria-label={t.kamus.noIllustration}
      title={t.kamus.noIllustration}
    >
      <span className="font-bold">你好</span>
    </div>
  );
}

export default function WordCard({ word }: { word: Word }) {
  const { progress, toggleMemorized } = useProgress();
  const { t, lang } = useLang();
  const memorized = progress.memorized.includes(word.h);

  return (
    <article className="flex flex-col rounded-2xl border border-red-100 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-4xl font-bold leading-tight text-stone-900">{word.h}</div>
          <div className="mt-1 text-base text-red-700">{word.p}</div>
          <div className="mt-1 text-stone-700">{wordMeaning(word, lang)}</div>
          <span className="mt-2 inline-block rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700">
            HSK {word.l}
          </span>
        </div>
        <button
          type="button"
          onClick={() => toggleMemorized(word.h)}
          className={`shrink-0 rounded-full border px-3 py-1.5 text-sm font-medium ${
            memorized
              ? "border-amber-400 bg-amber-100 text-amber-800"
              : "border-stone-300 text-stone-500 hover:border-amber-400 hover:text-amber-700"
          }`}
          aria-label={memorized ? t.kamus.removeMemorizedAria : t.kamus.markMemorizedAria}
        >
          {memorized ? t.kamus.memorized : t.kamus.markMemorized}
        </button>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <SpeakButton text={word.h} />
        <WordImage hanzi={word.h} />
      </div>
      {word.s && (
        <div className="mt-3 rounded-xl bg-amber-50 p-3 text-sm">
          <div className="text-base font-medium text-stone-800">{word.s.t}</div>
          <div className="text-red-700">{word.s.p}</div>
          <div className="text-stone-600">{sentenceMeaning(word.s, lang)}</div>
          <div className="mt-2">
            <SpeakButton text={word.s.t} label={t.kamus.listenSentence} />
          </div>
        </div>
      )}
    </article>
  );
}
