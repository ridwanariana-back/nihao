import vocabData from "@/data/vocab.json";
import wordImagesData from "@/data/word-images.json";

export interface Example {
  t: string;
  p: string;
  i: string;
  ie?: string;
}

export interface Word {
  h: string;
  p: string;
  m: string;
  e: string;
  l: number;
  s?: Example;
}

export type LearnLang = "en" | "id";

/** Arti kata mengikuti bahasa aktif: EN -> arti Inggris, ID -> arti Indonesia. */
export function wordMeaning(w: Word, lang: LearnLang): string {
  return lang === "en" ? w.e || w.m : w.m;
}

/** Terjemahan contoh kalimat mengikuti bahasa aktif. */
export function sentenceMeaning(s: Example, lang: LearnLang): string {
  return lang === "en" ? s.ie ?? s.i : s.i;
}

export const VOCAB: Word[] = vocabData as Word[];

export const WORD_IMAGES: Record<string, string> = wordImagesData as Record<
  string,
  string
>;

export function wordImage(hanzi: string): string | undefined {
  return WORD_IMAGES[hanzi];
}

export interface LevelInfo {
  level: number;
  count: number;
  cumulative: number;
  title: string;
  desc: string;
  descEn: string;
  target: string;
  targetEn: string;
}

/** Deskripsi level mengikuti bahasa aktif (konten kata tetap apa adanya). */
export function levelDesc(lv: LevelInfo, lang: "en" | "id"): string {
  return lang === "en" ? lv.descEn : lv.desc;
}

export function levelTarget(lv: LevelInfo, lang: "en" | "id"): string {
  return lang === "en" ? lv.targetEn : lv.target;
}

export const LEVELS: LevelInfo[] = [
  {
    level: 1,
    count: 150,
    cumulative: 150,
    title: "HSK 1",
    desc: "Sapaan, angka, keluarga, waktu, kata kerja sehari-hari.",
    descEn: "Greetings, numbers, family, time, everyday verbs.",
    target: "Percakapan sangat dasar.",
    targetEn: "Very basic conversation.",
  },
  {
    level: 2,
    count: 147,
    cumulative: 297,
    title: "HSK 2",
    desc: "Rutinitas, belanja, arah, cuaca, kegiatan sehari-hari.",
    descEn: "Routines, shopping, directions, weather, daily activities.",
    target: "Bicara soal kehidupan sehari-hari.",
    targetEn: "Talking about everyday life.",
  },
  {
    level: 3,
    count: 298,
    cumulative: 595,
    title: "HSK 3",
    desc: "Opini, rencana, perbandingan, kalimat majemuk sederhana.",
    descEn: "Opinions, plans, comparisons, simple compound sentences.",
    target: "Cerita soal pengalaman dan rencana.",
    targetEn: "Talking about experiences and plans.",
  },
  {
    level: 4,
    count: 598,
    cumulative: 1193,
    title: "HSK 4",
    desc: "Topik sosial, pekerjaan, berita, argumen sederhana.",
    descEn: "Social topics, work, news, simple arguments.",
    target: "Diskusi topik umum dengan lancar.",
    targetEn: "Discussing general topics fluently.",
  },
  {
    level: 5,
    count: 1298,
    cumulative: 2491,
    title: "HSK 5",
    desc: "Topik abstrak, idiom umum, artikel/berita.",
    descEn: "Abstract topics, common idioms, articles and news.",
    target: "Membaca koran dan berdiskusi mendalam.",
    targetEn: "Reading newspapers and discussing in depth.",
  },
  {
    level: 6,
    count: 2500,
    cumulative: 4991,
    title: "HSK 6",
    desc: "Bahasa formal, peribahasa (chengyu), topik kompleks.",
    descEn: "Formal language, idioms (chengyu), complex topics.",
    target: "Setara penutur mahir.",
    targetEn: "Near-native fluency.",
  },
];

export function wordsByLevel(level: number): Word[] {
  return VOCAB.filter((w) => w.l === level);
}

export function lessonsForLevel(level: number): Word[][] {
  const words = wordsByLevel(level);
  const lessons: Word[][] = [];
  for (let i = 0; i < words.length; i += 20) {
    lessons.push(words.slice(i, i + 20));
  }
  return lessons;
}

/** Hapus tanda nada pinyin (ā→a, ǒ→o, ...) + huruf kecil + rapikan spasi. */
const TONE_MAP: Record<string, string> = {
  ā: "a", á: "a", ǎ: "a", à: "a",
  ē: "e", é: "e", ě: "e", è: "e",
  ī: "i", í: "i", ǐ: "i", ì: "i",
  ō: "o", ó: "o", ǒ: "o", ò: "o",
  ū: "u", ú: "u", ǔ: "u", ù: "u",
  ǖ: "u", ǘ: "u", ǚ: "u", ǜ: "u", ü: "u",
};
export function normalizePinyin(p: string): string {
  return p
    .toLowerCase()
    .split("")
    .map((c) => TONE_MAP[c] ?? c)
    .join("")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Angka nada suku kata pertama, mis. "nǐ" -> 3, "hǎo" -> 3, "ma" -> 0. */
export function firstTone(pinyin: string): number {
  const first = pinyin.trim().split(/\s+/)[0] ?? "";
  const tones: Record<string, number> = {
    ā: 1, á: 2, ǎ: 3, à: 4,
    ē: 1, é: 2, ě: 3, è: 4,
    ī: 1, í: 2, ǐ: 3, ì: 4,
    ō: 1, ó: 2, ǒ: 3, ò: 4,
    ū: 1, ú: 2, ǔ: 3, ù: 4,
    ǖ: 1, ǘ: 2, ǚ: 3, ǜ: 4,
  };
  for (const ch of first) {
    if (tones[ch]) return tones[ch];
  }
  return 0;
}

export function searchWords(query: string, level: number | null): Word[] {
  const q = query.trim();
  if (!q) return level ? wordsByLevel(level) : VOCAB;
  const qNorm = normalizePinyin(q);
  const qLower = q.toLowerCase();
  return VOCAB.filter((w) => {
    if (level && w.l !== level) return false;
    if (w.h.includes(q)) return true;
    if (normalizePinyin(w.p).includes(qNorm) && qNorm.length > 0) return true;
    if (w.m.toLowerCase().includes(qLower)) return true;
    if (w.e.toLowerCase().includes(qLower)) return true;
    return false;
  });
}

/** Acak array (Fisher-Yates), tanpa mengubah aslinya. */
export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Ambil n pengecoh acak dari level yang sama (tidak termasuk jawaban benar). */
export function distractors(word: Word, n: number, pool: Word[]): Word[] {
  const others = shuffle(pool.filter((w) => w.h !== word.h));
  const picked: Word[] = [];
  const seen = new Set<string>();
  for (const w of others) {
    if (picked.length >= n) break;
    if (seen.has(w.h)) continue;
    seen.add(w.h);
    picked.push(w);
  }
  return picked;
}

/** Normalisasi teks hasil SpeechRecognition untuk dibandingkan dengan target. */
export function normalizeHeard(text: string): string {
  return text.replace(/[\s.,!?，。！？、；：·'"“”‘’\-]/g, "");
}
