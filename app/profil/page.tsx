"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { LEVELS, VOCAB } from "@/lib/vocab";
import { useProgress } from "@/lib/progress";

export default function ProfilPage() {
  const { data: session } = useSession();
  const { progress, loaded, setProfile, resetProgress } = useProgress();
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (loaded) setName(progress.displayName || session?.user?.name || "");
  }, [loaded, progress.displayName, session?.user?.name]);

  const displayName = progress.displayName || session?.user?.name || "Pembelajar";
  const photo = progress.avatarUrl || session?.user?.image || null;
  const bestScores = Object.entries(progress.bestScores);

  async function saveName() {
    setSaving(true);
    setProfile({ displayName: name.trim() || undefined });
    // Beri waktu debounce menyimpan ke server
    setTimeout(() => {
      setSaving(false);
      setSavedMsg("Nama tampilan disimpan. Perubahan ini hanya di Nihao, tidak mengubah akun Google-mu.");
    }, 900);
  }

  async function onAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setUploadMsg("Pilih file gambar (JPG/PNG).");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadMsg("Ukuran foto maksimal 5 MB.");
      return;
    }
    setUploading(true);
    setUploadMsg("");
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/profile/avatar", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal mengunggah foto.");
      setProfile({ avatarUrl: data.url });
      setUploadMsg("Foto profil diperbarui. Foto lama dihapus dari penyimpanan.");
    } catch (err) {
      setUploadMsg(err instanceof Error ? err.message : "Gagal mengunggah foto.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function doReset() {
    await resetProgress();
    setConfirmReset(false);
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-extrabold text-stone-900">Profil 👤</h1>

      <section className="rounded-2xl border border-red-100 bg-white p-5">
        <div className="flex items-center gap-4">
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt={displayName} className="h-20 w-20 rounded-full object-cover ring-2 ring-amber-400" />
          ) : (
            <span className="flex h-20 w-20 items-center justify-center rounded-full bg-red-700 text-3xl font-bold text-white ring-2 ring-amber-400">
              {displayName.charAt(0).toUpperCase()}
            </span>
          )}
          <div>
            <div className="text-xl font-bold text-stone-900">{displayName}</div>
            <div className="text-sm text-stone-500">{session?.user?.email}</div>
            <div className="text-xs text-stone-400">Masuk dengan Google</div>
          </div>
        </div>

        <div className="mt-5">
          <label className="text-sm font-medium text-stone-700">
            Nama tampilan (hanya di Nihao)
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-full border border-stone-300 px-4 py-2.5 outline-none focus:border-red-500"
              placeholder="Namamu di Nihao"
            />
          </label>
          <button
            onClick={saveName}
            disabled={saving}
            className="mt-3 rounded-full bg-red-700 px-5 py-2.5 font-semibold text-white hover:bg-red-800 disabled:opacity-60"
          >
            {saving ? "Menyimpan…" : "Simpan nama"}
          </button>
          {savedMsg && <p className="mt-2 text-sm text-green-700">{savedMsg}</p>}
        </div>

        <div className="mt-5">
          <label className="text-sm font-medium text-stone-700">
            Foto profil (hanya di Nihao, tidak mengubah foto Google)
            <input
              type="file"
              accept="image/*"
              onChange={onAvatarChange}
              disabled={uploading}
              className="mt-1 block w-full text-sm text-stone-600 file:mr-3 file:rounded-full file:border-0 file:bg-red-700 file:px-4 file:py-2 file:font-semibold file:text-white hover:file:bg-red-800"
            />
          </label>
          {uploading && <p className="mt-2 text-sm text-stone-500">Mengunggah foto…</p>}
          {uploadMsg && <p className="mt-2 text-sm text-stone-600">{uploadMsg}</p>}
        </div>
      </section>

      <section className="rounded-2xl border border-red-100 bg-white p-5">
        <h2 className="text-lg font-bold text-stone-900">Statistik belajar</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 text-center">
          <div className="rounded-xl bg-red-50 p-3">
            <div className="text-2xl font-extrabold text-red-700">{progress.memorized.length}</div>
            <div className="text-xs text-stone-600">kata hafal dari {VOCAB.length}</div>
          </div>
          <div className="rounded-xl bg-red-50 p-3">
            <div className="text-2xl font-extrabold text-red-700">{progress.lessonsDone.length}</div>
            <div className="text-xs text-stone-600">pelajaran selesai</div>
          </div>
          <div className="rounded-xl bg-red-50 p-3">
            <div className="text-2xl font-extrabold text-red-700">{progress.pronunciationHistory.length}</div>
            <div className="text-xs text-stone-600">sesi pelafalan</div>
          </div>
          <div className="rounded-xl bg-red-50 p-3">
            <div className="text-2xl font-extrabold text-red-700">
              {bestScores.length ? Math.max(...bestScores.map(([, v]) => v)) : "—"}
            </div>
            <div className="text-xs text-stone-600">skor latihan terbaik /10</div>
          </div>
        </div>
        {bestScores.length > 0 && (
          <div className="mt-4 space-y-1 text-sm">
            {bestScores
              .sort(([a], [b]) => a.localeCompare(b))
              .map(([key, val]) => {
                const [lv, mode] = key.split("-");
                const modeName: Record<string, string> = {
                  arti: "Tebak Arti",
                  pinyin: "Tebak Pinyin",
                  dengar: "Dengarkan",
                  hanzi: "Tebak Hanzi",
                };
                return (
                  <div key={key} className="flex justify-between border-b border-stone-100 py-1">
                    <span>HSK {lv} · {modeName[mode] ?? mode}</span>
                    <b>{val}/10</b>
                  </div>
                );
              })}
          </div>
        )}
        {progress.pronunciationHistory.length > 0 && (
          <div className="mt-4">
            <h3 className="font-semibold text-stone-800">Riwayat pelafalan terakhir</h3>
            <ul className="mt-2 space-y-1 text-sm text-stone-600">
              {progress.pronunciationHistory.slice(0, 5).map((h, i) => (
                <li key={i} className="flex justify-between border-b border-stone-100 py-1">
                  <span>
                    {new Date(h.date).toLocaleDateString("id-ID")} · HSK {h.level} · {h.mode}
                  </span>
                  <b>{h.score}/10</b>
                </li>
              ))}
            </ul>
          </div>
        )}
        <p className="mt-3 text-xs text-stone-400">
          Progres tersimpan di server Nihao dan tersinkron di semua perangkatmu.
        </p>
      </section>

      <section className="rounded-2xl border border-red-200 bg-red-50 p-5">
        <h2 className="font-bold text-red-800">Reset progres</h2>
        <p className="mt-1 text-sm text-stone-600">
          Menghapus semua kata hafal, pelajaran selesai, skor, dan riwayat
          pelafalanmu dari server. Tindakan ini tidak bisa dibatalkan.
        </p>
        {!confirmReset ? (
          <button
            onClick={() => setConfirmReset(true)}
            className="mt-3 rounded-full bg-white px-5 py-2.5 font-semibold text-red-700 ring-1 ring-red-400"
          >
            Reset progres…
          </button>
        ) : (
          <div className="mt-3 flex gap-2">
            <button
              onClick={doReset}
              className="rounded-full bg-red-700 px-5 py-2.5 font-semibold text-white hover:bg-red-800"
            >
              Ya, hapus semua progres
            </button>
            <button
              onClick={() => setConfirmReset(false)}
              className="rounded-full bg-white px-5 py-2.5 font-semibold text-stone-700 ring-1 ring-stone-300"
            >
              Batal
            </button>
          </div>
        )}
      </section>

      <p className="text-center text-xs text-stone-400">
        Level HSK: {LEVELS.map((l) => `HSK ${l.level}: ${l.count}`).join(" · ")}
      </p>
    </div>
  );
}
