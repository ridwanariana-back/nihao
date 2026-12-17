import Link from "next/link";
import { LEVELS } from "@/lib/vocab";

export default function PelafalanIndex() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-stone-900">Latihan Pelafalan 发音</h1>
        <p className="text-sm text-stone-600">
          Latih pengucapanmu dengan mikrofon, atau pilih mode tanpa mic yang
          melatih pendengaran dan nada. Pilih level untuk mulai.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {LEVELS.map((lv) => (
          <Link
            key={lv.level}
            href={`/pelafalan/${lv.level}`}
            className="rounded-2xl border border-red-100 bg-white p-5 shadow-sm hover:border-amber-400 hover:shadow-md"
          >
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-extrabold text-red-700">{lv.title}</span>
              <span className="text-sm font-semibold text-amber-600">{lv.count} kata</span>
            </div>
            <p className="mt-2 text-sm text-stone-600">{lv.desc}</p>
            <span className="mt-3 inline-block text-sm font-semibold text-red-700">
              Mulai pelafalan →
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
