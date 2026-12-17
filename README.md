# Nihao — Belajar Bahasa Mandarin HSK 1–6

Web belajar Bahasa Mandarin berbahasa Indonesia: 4.991 kata HSK 1–6, kamus
dengan suara, flashcard per pelajaran, latihan soal, dan latihan pelafalan
(mic + mode tanpa mic). Progres tersimpan di server per akun Google.

**Stack:** Next.js (App Router) + TypeScript + Tailwind CSS v4, Auth.js v5
(next-auth) login Google (strategi JWT, tanpa database), Vercel Blob untuk
progres user & foto profil.

## Menjalankan lokal

```bash
npm install
cp .env.example .env.local   # lalu isi nilainya (lihat bawah)
npm run dev                  # http://localhost:3000
npm run build                # build produksi
```

## Environment variables

Isi di `.env.local` (lokal) atau di Vercel → Project Settings → Environment
Variables (produksi). **Jangan commit nilai asli.**

| Variabel | Keterangan |
| --- | --- |
| `GOOGLE_CLIENT_ID` | OAuth client ID dari Google Cloud Console |
| `GOOGLE_CLIENT_SECRET` | OAuth client secret |
| `AUTH_SECRET` | Secret Auth.js — generate: `npx auth secret` |
| `AUTH_URL` | URL publik aplikasi, mis. `https://nihao-mocha.vercel.app` (lokal: `http://localhost:3000`). Wajib di produksi agar Auth.js mengenali host. |
| `BLOB_READ_WRITE_TOKEN` | Token Vercel Blob (otomatis ada saat Blob store dihubungkan ke proyek) |

## Redirect URI Google (WAJIB ditambahkan)

Di Google Cloud Console → APIs & Services → Credentials → OAuth client →
**Authorized redirect URIs**, tambahkan:

```
https://nihao-mocha.vercel.app/api/auth/callback/google
http://localhost:3000/api/auth/callback/google
```

Tanpa ini, tombol "Masuk dengan Google" akan gagal dengan `redirect_uri_mismatch`.

## Data kosakata

Satu-satunya sumber: `data/vocab.json` — 4.991 kata HSK 1–6 (150/147/298/598/
1.298/2.500), format `{h, p, m, l, s?}`. Jangan ubah hanzi/pinyin/arti.

`data/word-images.json` — pemetaan `hanzi -> URL gambar` (Vercel Blob) untuk
ilustrasi kata. Saat ini `{}` (kosong); kode menampilkan placeholder gradasi
kalau belum ada gambar untuk sebuah kata.

## Progres user (server, bukan localStorage)

`GET/POST/DELETE /api/progress` (wajib login) membaca/menulis JSON privat di
Vercel Blob dengan key `users/<google-sub>.json`:

```json
{
  "memorized": ["你", "好"],
  "lessonsDone": ["1-3"],
  "bestScores": { "1-arti": 9 },
  "pronunciationHistory": [{ "date": "...", "level": 1, "score": 8, "mode": "mic" }],
  "lastPosition": { "level": 1, "lesson": 3, "index": 5 },
  "displayName": "Nama Tampilan",
  "avatarUrl": "https://.../avatars/....jpg"
}
```

Foto profil: `POST /api/profile/avatar` (multipart `file`, maks 5 MB) →
upload ke Blob publik `avatars/<sub>-<ts>.jpg`, foto lama dihapus (`del()`),
URL disimpan di progres user. Perubahan nama/foto hanya di sisi Nihao, tidak
mengubah akun Google.

## Halaman

| Route | Isi |
| --- | --- |
| `/` | Beranda: kartu 6 level HSK, ringkasan progres, bar per level, info HSK 3.0 |
| `/login` | Gerbang login Google |
| `/kamus` | Kamus: filter level, cari hanzi/pinyin tanpa nada/arti, TTS, tandai hafal, paginasi 24/halaman |
| `/belajar/[level]` | Daftar pelajaran (20 kata/pelajaran) |
| `/belajar/[level]/[lesson]` | Flashcard + kuis 5 soal |
| `/latihan/[level]` | 4 mode × 10 soal: Tebak Arti, Tebak Pinyin, Dengarkan, Tebak Hanzi |
| `/pelafalan/[level]` | Diagnostik mic, mode mic (SpeechRecognition zh-CN), Tes Tanpa Mic (Dengarkan & Pilih, Tebak Nada, Ketik Pinyin) |
| `/profil` | Nama tampilan + foto profil (khusus Nihao), statistik, reset progres |

Semua halaman belajar dilindungi `proxy.ts` (Auth.js) — pengguna belum login
dialihkan ke `/login`.

## SEO

Metadata (title/description/keywords/Open Graph/Twitter) + JSON-LD WebSite &
Course di `app/layout.tsx`, `app/sitemap.ts`, `app/robots.ts`, logo di
`public/logo.svg`, `public/icon.svg`, `public/favicon.ico`, dan
`public/apple-touch-icon.png` (merah #B91C1C + emas #D4AF37).
