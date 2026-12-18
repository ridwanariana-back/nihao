"use client";

import { useMemo, useState } from "react";
import { LEVELS, searchWords } from "@/lib/vocab";
import WordCard from "@/components/WordCard";
import { fmt, useLang } from "@/lib/i18n";

const PAGE_SIZE = 24;

export default function KamusPage() {
  const { t, lang } = useLang();
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState<number | null>(null);
  const [page, setPage] = useState(1);

  const results = useMemo(() => searchWords(query, level), [query, level]);
  const totalPages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const shown = results.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-stone-900">{t.kamus.title}</h1>
        <p className="text-sm text-stone-600">{t.kamus.desc}</p>
      </div>

      <input
        type="search"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setPage(1);
        }}
        placeholder={t.kamus.searchPlaceholder}
        className="w-full rounded-full border border-red-200 bg-white px-5 py-3 text-base outline-none focus:border-red-500 focus:ring-2 focus:ring-red-200"
      />

      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => { setLevel(null); setPage(1); }}
          className={`rounded-full px-4 py-1.5 text-sm font-medium ${level === null ? "bg-red-700 text-white" : "bg-white text-stone-700 ring-1 ring-stone-300"}`}
        >
          {t.kamus.all}
        </button>
        {LEVELS.map((lv) => (
          <button
            key={lv.level}
            onClick={() => { setLevel(lv.level); setPage(1); }}
            className={`rounded-full px-4 py-1.5 text-sm font-medium ${level === lv.level ? "bg-red-700 text-white" : "bg-white text-stone-700 ring-1 ring-stone-300"}`}
          >
            HSK {lv.level} ({lv.count})
          </button>
        ))}
      </div>

      <p className="text-sm text-stone-500">
        {fmt(t.kamus.wordsFound, {
          n: results.length.toLocaleString(lang === "id" ? "id-ID" : "en-US"),
          page: safePage,
          total: totalPages,
        })}
      </p>

      {shown.length === 0 ? (
        <p className="rounded-2xl bg-white p-6 text-center text-stone-500">
          {t.kamus.noResults}
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((w) => (
            <WordCard key={`${w.l}-${w.h}`} word={w} />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <button
            disabled={safePage <= 1}
            onClick={() => setPage(safePage - 1)}
            className="rounded-full bg-white px-4 py-2 text-sm font-medium ring-1 ring-stone-300 disabled:opacity-40"
          >
            {t.common.previous}
          </button>
          <span className="text-sm text-stone-600">
            {safePage} / {totalPages}
          </span>
          <button
            disabled={safePage >= totalPages}
            onClick={() => setPage(safePage + 1)}
            className="rounded-full bg-white px-4 py-2 text-sm font-medium ring-1 ring-stone-300 disabled:opacity-40"
          >
            {t.common.next}
          </button>
        </div>
      )}
    </div>
  );
}
