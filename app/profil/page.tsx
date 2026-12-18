"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { LEVELS, VOCAB } from "@/lib/vocab";
import { useProgress } from "@/lib/progress";
import { useGuest } from "@/lib/guest";
import { fmt, useLang } from "@/lib/i18n";

export default function ProfilPage() {
  const { data: session } = useSession();
  const { progress, loaded, setProfile, resetProgress, isGuestProgress } = useProgress();
  const { isGuest, guestMode, guestName, setGuestName } = useGuest();
  const { t, lang } = useLang();
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);

  // Tamu menang (temuan B): flag mode tamu aktif -> perlakukan sebagai
  // tamu sepenuhnya walau sesi Google kebetulan masih hidup.
  const isGuestOnly = isGuest && (guestMode || !session);

  // Isi field nama sekali saat profil selesai dimuat (nama bisa berubah setelah fetch).
  useEffect(() => {
    if (!loaded) return;
    if (isGuestOnly) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setName(guestName || progress.displayName || "");
    } else {
      setName(progress.displayName || session?.user?.name || "");
    }
  }, [loaded, progress.displayName, session?.user?.name, isGuestOnly, guestName]);

  const displayName = isGuestOnly
    ? progress.displayName || guestName || t.nav.guest
    : progress.displayName ||
      session?.user?.name ||
      (isGuest ? guestName || t.nav.guest : "") ||
      t.nav.guest;
  const photo = isGuestOnly
    ? progress.avatarUrl || null
    : progress.avatarUrl || session?.user?.image || null;
  const bestScores = Object.entries(progress.bestScores);

  function modeName(mode: string): string {
    if (mode === "arti") return t.latihan.modeArti;
    if (mode === "pinyin") return t.latihan.modePinyin;
    if (mode === "dengar") return t.latihan.modeDengar;
    if (mode === "hanzi") return t.latihan.modeHanzi;
    if (mode === "mic") return "Mic";
    if (mode === "listen") return t.pelafalan.listenChoose;
    if (mode === "tone") return t.pelafalan.guessTone;
    if (mode === "type") return t.pelafalan.typePinyin;
    if (mode === "tanpa-mic") return t.profil.modeNoMic;
    return mode;
  }

  async function saveName() {
    setSaving(true);
    if (isGuestOnly) {
      // Tamu: nama hanya lokal di perangkat ini, tidak menyentuh profil Google.
      setGuestName(name.trim());
      setProfile({ displayName: name.trim() || undefined });
      setTimeout(() => {
        setSaving(false);
        setSavedMsg(t.profil.guestSavedNote);
      }, 400);
      return;
    }
    setProfile({ displayName: name.trim() || undefined });
    // Beri waktu debounce menyimpan ke server
    setTimeout(() => {
      setSaving(false);
      setSavedMsg(t.profil.savedMsg);
    }, 900);
  }

  /** Petakan kode error API avatar ke pesan i18n — jangan tampilkan mentah. */
  function avatarErrorMessage(code: string): string {
    switch (code) {
      case "blob_token_missing":
        return t.profil.avatarErrBlobToken;
      case "no_file":
        return t.profil.avatarErrNoFile;
      case "not_image":
        return t.profil.avatarErrNotImage;
      case "too_big":
        return t.profil.photoTooBig;
      default:
        return t.profil.uploadFailed;
    }
  }

  async function onAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setUploadMsg(t.profil.photoPickImage);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadMsg(t.profil.photoTooBig);
      return;
    }
    setUploading(true);
    setUploadMsg("");
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/profile/avatar", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok)
        throw new Error(
          avatarErrorMessage(
            typeof data.error === "string" ? data.error : "",
          ),
        );
      setProfile({ avatarUrl: data.url });
      setUploadMsg(t.profil.photoUpdated);
    } catch (err) {
      setUploadMsg(err instanceof Error ? err.message : t.profil.uploadFailed);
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
      <h1 className="text-2xl font-extrabold text-stone-900">{t.profil.title}</h1>

      {isGuestOnly && (
        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
          <h2 className="font-bold text-stone-900">{t.profil.guestTitle}</h2>
          <p className="mt-1 text-sm text-stone-600">{t.profil.guestDesc}</p>
          <Link
            href="/login"
            className="mt-3 inline-block rounded-full bg-red-700 px-5 py-2.5 font-semibold text-white hover:bg-red-800"
          >
            {t.profil.signInToSave}
          </Link>
        </section>
      )}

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
            {!isGuestOnly && session?.user?.email && (
              <div className="text-sm text-stone-500">{session.user.email}</div>
            )}
            <div className="text-xs text-stone-400">
              {isGuestOnly ? t.profil.guestTitle : t.profil.signedInGoogle}
            </div>
          </div>
        </div>

        <div className="mt-5">
          <label className="text-sm font-medium text-stone-700">
            {isGuestOnly ? t.profil.guestNameLabel : t.profil.displayNameLabel}
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-full border border-stone-300 px-4 py-2.5 outline-none focus:border-red-500"
              placeholder={isGuestOnly ? t.nav.guest : t.profil.displayNamePlaceholder}
            />
          </label>
          <button
            onClick={saveName}
            disabled={saving}
            className="mt-3 rounded-full bg-red-700 px-5 py-2.5 font-semibold text-white hover:bg-red-800 disabled:opacity-60"
          >
            {saving ? t.profil.saving : t.profil.saveName}
          </button>
          {savedMsg && <p className="mt-2 text-sm text-green-700">{savedMsg}</p>}
        </div>

        {!isGuestOnly && (
          <div className="mt-5">
            <label className="text-sm font-medium text-stone-700">
              {t.profil.photoLabel}
              <input
                type="file"
                accept="image/*"
                onChange={onAvatarChange}
                disabled={uploading}
                className="mt-1 block w-full text-sm text-stone-600 file:mr-3 file:rounded-full file:border-0 file:bg-red-700 file:px-4 file:py-2 file:font-semibold file:text-white hover:file:bg-red-800"
              />
            </label>
            {uploading && <p className="mt-2 text-sm text-stone-500">{t.profil.uploading}</p>}
            {uploadMsg && <p className="mt-2 text-sm text-stone-600">{uploadMsg}</p>}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-red-100 bg-white p-5">
        <h2 className="text-lg font-bold text-stone-900">{t.profil.statsTitle}</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 text-center">
          <div className="rounded-xl bg-red-50 p-3">
            <div className="text-2xl font-extrabold text-red-700">{progress.memorized.length}</div>
            <div className="text-xs text-stone-600">
              {fmt(t.profil.wordsMemorized, { total: VOCAB.length })}
            </div>
          </div>
          <div className="rounded-xl bg-red-50 p-3">
            <div className="text-2xl font-extrabold text-red-700">{progress.lessonsDone.length}</div>
            <div className="text-xs text-stone-600">{t.profil.lessonsDone}</div>
          </div>
          <div className="rounded-xl bg-red-50 p-3">
            <div className="text-2xl font-extrabold text-red-700">{progress.pronunciationHistory.length}</div>
            <div className="text-xs text-stone-600">{t.profil.pronSessions}</div>
          </div>
          <div className="rounded-xl bg-red-50 p-3">
            <div className="text-2xl font-extrabold text-red-700">
              {bestScores.length ? Math.max(...bestScores.map(([, v]) => v)) : "—"}
            </div>
            <div className="text-xs text-stone-600">{t.profil.bestScore}</div>
          </div>
        </div>
        {bestScores.length > 0 && (
          <div className="mt-4 space-y-1 text-sm">
            {bestScores
              .sort(([a], [b]) => a.localeCompare(b))
              .map(([key, val]) => {
                const [lv, mode] = key.split("-");
                return (
                  <div key={key} className="flex justify-between border-b border-stone-100 py-1">
                    <span>HSK {lv} · {modeName(mode ?? "")}</span>
                    <b>{val}/10</b>
                  </div>
                );
              })}
          </div>
        )}
        {progress.pronunciationHistory.length > 0 && (
          <div className="mt-4">
            <h3 className="font-semibold text-stone-800">{t.profil.recentPron}</h3>
            <ul className="mt-2 space-y-1 text-sm text-stone-600">
              {progress.pronunciationHistory.slice(0, 5).map((h, i) => (
                <li key={i} className="flex justify-between border-b border-stone-100 py-1">
                  <span>
                    {new Date(h.date).toLocaleDateString(lang === "id" ? "id-ID" : "en-US")} · HSK {h.level} · {modeName(h.mode)}
                  </span>
                  <b>{h.score}/10</b>
                </li>
              ))}
            </ul>
          </div>
        )}
        <p className="mt-3 text-xs text-stone-400">
          {isGuestProgress ? t.profil.guestStatsNote : t.profil.syncedNote}
        </p>
      </section>

      <section className="rounded-2xl border border-red-200 bg-red-50 p-5">
        <h2 className="font-bold text-red-800">{t.profil.resetTitle}</h2>
        <p className="mt-1 text-sm text-stone-600">
          {isGuestOnly ? t.profil.guestResetDesc : t.profil.resetDesc}
        </p>
        {!confirmReset ? (
          <button
            onClick={() => setConfirmReset(true)}
            className="mt-3 rounded-full bg-white px-5 py-2.5 font-semibold text-red-700 ring-1 ring-red-400"
          >
            {t.profil.resetBtn}
          </button>
        ) : (
          <div className="mt-3 flex gap-2">
            <button
              onClick={doReset}
              className="rounded-full bg-red-700 px-5 py-2.5 font-semibold text-white hover:bg-red-800"
            >
              {t.profil.confirmDelete}
            </button>
            <button
              onClick={() => setConfirmReset(false)}
              className="rounded-full bg-white px-5 py-2.5 font-semibold text-stone-700 ring-1 ring-stone-300"
            >
              {t.common.cancel}
            </button>
          </div>
        )}
      </section>

      <p className="text-center text-xs text-stone-400">
        {t.profil.levelSummary} {LEVELS.map((l) => `HSK ${l.level}: ${l.count}`).join(" · ")}
      </p>
    </div>
  );
}
