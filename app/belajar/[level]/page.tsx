import Link from "next/link";
import { notFound } from "next/navigation";
import { LEVELS, lessonsForLevel } from "@/lib/vocab";

export default async function BelajarLevelPage({
  params,
}: {
  params: Promise<{ level: string }>;
}) {
  const { level } = await params;
  const lv = Number(level);
  const info = LEVELS.find((l) => l.level === lv);
  if (!info || !Number.isInteger(lv)) notFound();
  const lessons = lessonsForLevel(lv);

  return (
    <div className="space-y-5">
      <div>
        <Link href="/belajar" className="text-sm text-red-700 hover:underline">
          ← Semua level
        </Link>
        <h1 className="mt-1 text-2xl font-extrabold text-stone-900">
          {info.title} — {info.count} kata
        </h1>
        <p className="text-sm text-stone-600">{info.desc} Target: {info.target}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {lessons.map((words, i) => (
          <Link
            key={i}
            href={`/belajar/${lv}/${i + 1}`}
            className="rounded-2xl border border-red-100 bg-white p-4 shadow-sm hover:border-amber-400 hover:shadow-md"
          >
            <div className="text-lg font-bold text-stone-900">Pelajaran {i + 1}</div>
            <div className="mt-1 text-sm text-stone-600">
              {words.length} kata · {words[0]?.h} … {words[words.length - 1]?.h}
            </div>
            <span className="mt-2 inline-block text-sm font-semibold text-red-700">
              Buka flashcard →
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
