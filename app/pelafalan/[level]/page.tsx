"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import {
  distractors,
  firstTone,
  normalizeHeard,
  normalizePinyin,
  shuffle,
  wordsByLevel,
  type Word,
} from "@/lib/vocab";
import { speak } from "@/lib/speech";
import { useProgress } from "@/lib/progress";

type NoMicMode = "listen" | "tone" | "type";

interface MicDiag {
  supported: boolean | null;
  permission: string;
  devices: MediaDeviceInfo[];
  error: string | null;
}

export default function PelafalanLevelPage() {
  const params = useParams();
  const level = Number(params.level);
  const { addPronunciation } = useProgress();

  const pool = useMemo(
    () => (Number.isInteger(level) && level >= 1 && level <= 6 ? wordsByLevel(level) : []),
    [level],
  );

  // ---------- Diagnostik mic ----------
  const [diag, setDiag] = useState<MicDiag>({
    supported: null,
    permission: "belum dicek",
    devices: [],
    error: null,
  });
  const [selectedDevice, setSelectedDevice] = useState<string>("");
  const [micLevel, setMicLevel] = useState(0);
  const [meterOn, setMeterOn] = useState(false);
  const meterStreamRef = useRef<MediaStream | null>(null);
  const meterRafRef = useRef<number>(0);

  const checkSupport = useCallback(() => {
    const supported =
      typeof window !== "undefined" &&
      !!(window.SpeechRecognition || window.webkitSpeechRecognition);
    setDiag((d) => ({ ...d, supported }));
    return supported;
  }, []);

  const checkPermission = useCallback(async () => {
    try {
      const nav = navigator as Navigator & {
        permissions?: { query: (o: { name: string }) => Promise<{ state: string }> };
      };
      if (nav.permissions) {
        const res = await nav.permissions.query({ name: "microphone" as PermissionName });
        setDiag((d) => ({ ...d, permission: res.state }));
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
      setDiag((d) => ({ ...d, permission: "granted", error: null }));
      const devices = await navigator.mediaDevices.enumerateDevices();
      const inputs = devices.filter((d) => d.kind === "audioinput");
      setDiag((d) => ({ ...d, devices: inputs }));
      if (inputs[0]) setSelectedDevice(inputs[0].deviceId);
    } catch (e) {
      const err = e as DOMException;
      let msg = "Tidak bisa mengakses mikrofon.";
      if (err?.name === "NotAllowedError") msg = "Izin mikrofon ditolak — izinkan mic di pengaturan browser (ikon gembok di address bar).";
      else if (err?.name === "NotFoundError") msg = "Tidak ada mikrofon yang ditemukan di perangkat ini.";
      else if (err?.name === "NotSupportedError") msg = "Browser ini tidak mendukung akses mikrofon.";
      setDiag((d) => ({ ...d, permission: "denied", error: msg }));
    }
  }, []);

  useEffect(() => {
    checkSupport();
    return () => {
      if (meterRafRef.current) cancelAnimationFrame(meterRafRef.current);
      meterStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [checkSupport]);

  async function toggleMeter() {
    if (meterOn) {
      setMeterOn(false);
      setMicLevel(0);
      if (meterRafRef.current) cancelAnimationFrame(meterRafRef.current);
      meterStreamRef.current?.getTracks().forEach((t) => t.stop());
      meterStreamRef.current = null;
      return;
    }
    try {
      const constraints: MediaStreamConstraints = {
        audio: selectedDevice ? { deviceId: { exact: selectedDevice } } : true,
      };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      meterStreamRef.current = stream;
      const ctx = new AudioContext();
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) {
          const v = (data[i] - 128) / 128;
          sum += v * v;
        }
        setMicLevel(Math.min(100, Math.round(Math.sqrt(sum / data.length) * 300)));
        meterRafRef.current = requestAnimationFrame(tick);
      };
      tick();
      setMeterOn(true);
    } catch (e) {
      const err = e as DOMException;
      setDiag((d) => ({
        ...d,
        error:
          err?.name === "NotAllowedError"
            ? "Izin mikrofon ditolak — izinkan mic di pengaturan browser."
            : "Tidak bisa membuka mikrofon.",
      }));
    }
  }

  // ---------- Mode mic ----------
  const [micWords, setMicWords] = useState<Word[]>([]);
  const [micIdx, setMicIdx] = useState(0);
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState<string | null>(null);
  const [micScore, setMicScore] = useState(0);
  const [micDone, setMicDone] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const recogRef = useRef<SpeechRecognitionInstance | null>(null);

  function startMicMode() {
    setMicWords(shuffle(pool).slice(0, 10));
    setMicIdx(0);
    setMicScore(0);
    setHeard(null);
    setMicDone(false);
    setMicError(null);
  }

  function listenOnce() {
    const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Ctor) {
      setMicError("Latihan pelafalan butuh Chrome di laptop/HP (izin mic). Di browser ini tidak tersedia.");
      return;
    }
    const target = micWords[micIdx];
    if (!target) return;
    const recog = new Ctor();
    recogRef.current = recog;
    recog.lang = "zh-CN";
    recog.interimResults = false;
    recog.maxAlternatives = 3;
    recog.continuous = false;
    setListening(true);
    setHeard(null);
    setMicError(null);
    recog.onresult = (e) => {
      const transcript = e.results[0]?.[0]?.transcript ?? "";
      setHeard(transcript);
      setListening(false);
      if (normalizeHeard(transcript) === normalizeHeard(target.h)) {
        setMicScore((s) => s + 1);
      }
    };
    recog.onerror = (e) => {
      setListening(false);
      if (e.error === "not-allowed") {
        setMicError("Izin mikrofon ditolak — izinkan mic di pengaturan browser, lalu coba lagi.");
      } else if (e.error === "no-speech") {
        setMicError("Tidak ada suara yang terdengar — coba bicara lebih dekat ke mic.");
      } else if (e.error === "audio-capture") {
        setMicError("Mikrofon tidak bisa dipakai — periksa apakah mic sedang dipakai aplikasi lain.");
      } else {
        setMicError(`Pengenalan suara gagal (${e.error}). Coba lagi.`);
      }
    };
    recog.onend = () => setListening(false);
    try {
      recog.start();
    } catch {
      setListening(false);
      setMicError("Tidak bisa memulai pengenalan suara. Coba lagi.");
    }
  }

  function nextMicWord() {
    if (micIdx + 1 >= micWords.length) {
      setMicDone(true);
      addPronunciation({
        date: new Date().toISOString(),
        level,
        score: micScore,
        mode: "mic",
      });
    } else {
      setMicIdx(micIdx + 1);
      setHeard(null);
    }
  }

  // ---------- Mode tanpa mic ----------
  const [noMicMode, setNoMicMode] = useState<NoMicMode | null>(null);
  const [nmQuestions, setNmQuestions] = useState<
    { word: Word; options: string[]; answer: string }[]
  >([]);
  const [nmQi, setNmQi] = useState(0);
  const [nmScore, setNmScore] = useState(0);
  const [nmPicked, setNmPicked] = useState<string | null>(null);
  const [nmTyped, setNmTyped] = useState("");
  const [nmDone, setNmDone] = useState(false);

  function startNoMic(mode: NoMicMode) {
    const picked = shuffle(pool).slice(0, 10);
    let questions: { word: Word; options: string[]; answer: string }[];
    if (mode === "listen") {
      questions = picked.map((w) => {
        const wrong = distractors(w, 3, pool).map((d) => d.p);
        return { word: w, options: shuffle([w.p, ...wrong]), answer: w.p };
      });
    } else if (mode === "tone") {
      questions = picked.map((w) => {
        const tone = firstTone(w.p);
        const others = [1, 2, 3, 4].filter((t) => t !== tone);
        return { word: w, options: shuffle([String(tone), ...others.map(String)]), answer: String(tone) };
      });
    } else {
      questions = picked.map((w) => ({ word: w, options: [], answer: normalizePinyin(w.p) }));
    }
    setNoMicMode(mode);
    setNmQuestions(questions);
    setNmQi(0);
    setNmScore(0);
    setNmPicked(null);
    setNmTyped("");
    setNmDone(false);
    if (mode !== "type") {
      setTimeout(() => speak(questions[0].word.h), 400);
    }
  }

  function answerNoMic(choice: string) {
    if (nmPicked !== null) return;
    const q = nmQuestions[nmQi];
    setNmPicked(choice);
    if (choice === q.answer) setNmScore((s) => s + 1);
  }

  function submitTyped() {
    if (nmPicked !== null) return;
    const q = nmQuestions[nmQi];
    const typed = normalizePinyin(nmTyped);
    setNmPicked(typed);
    if (typed === q.answer) setNmScore((s) => s + 1);
  }

  function nextNoMic() {
    if (nmQi + 1 >= nmQuestions.length) {
      setNmDone(true);
      addPronunciation({
        date: new Date().toISOString(),
        level,
        score: nmScore,
        mode: noMicMode ?? "tanpa-mic",
      });
    } else {
      setNmQi(nmQi + 1);
      setNmPicked(null);
      setNmTyped("");
      if (noMicMode !== "type") {
        setTimeout(() => speak(nmQuestions[nmQi + 1].word.h), 400);
      }
    }
  }

  if (!Number.isInteger(level) || pool.length === 0) notFound();

  const micTarget = micWords[micIdx];
  const nmQ = nmQuestions[nmQi];

  return (
    <div className="space-y-6">
      <div>
        <Link href="/pelafalan" className="text-sm text-red-700 hover:underline">
          ← Semua level
        </Link>
        <h1 className="mt-1 text-2xl font-extrabold text-stone-900">
          Latihan Pelafalan HSK {level} 发音
        </h1>
      </div>

      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm leading-relaxed text-stone-700">
        <p className="font-bold text-stone-900">Kenapa mic di Space lama sering gagal?</p>
        <p className="mt-1">
          Ruang Belajar Mandarin lama berjalan di dalam iframe/WebView, sehingga
          izin mikrofon sering diblokir oleh browser — bukan berarti headsetmu
          rusak. Di web Nihao ini (halaman penuh, HTTPS), mikrofon seharusnya
          jalan di Chrome laptop/HP asalkan izin mic diberikan. Kalau masih
          gagal, cek panel diagnostik di bawah — dan kamu tetap bisa berlatih
          lewat mode tanpa mic.
        </p>
        <p className="mt-2">
          Pengecekan memakai pengenalan suara di browser (Chrome). Perlu izin
          mikrofon dan internet. Nada yang kurang tepat kadang tetap lolos —
          dengarkan contoh suaranya dan tirukan nadanya.
        </p>
      </div>

      {/* Diagnostik mic */}
      <section className="rounded-2xl border border-red-100 bg-white p-5">
        <h2 className="text-lg font-bold text-stone-900">Diagnostik mikrofon</h2>
        <div className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
          <div className="rounded-xl bg-stone-50 p-3">
            <span className="font-medium">Dukungan SpeechRecognition: </span>
            {diag.supported === null
              ? "memeriksa…"
              : diag.supported
                ? "✅ Didukung browser ini"
                : "❌ Tidak didukung — pakai Chrome di laptop/HP"}
          </div>
          <div className="rounded-xl bg-stone-50 p-3">
            <span className="font-medium">Izin mikrofon: </span>
            {diag.permission === "granted"
              ? "✅ Diizinkan"
              : diag.permission === "denied"
                ? "❌ Ditolak / belum diizinkan"
                : diag.permission}
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            onClick={checkPermission}
            className="rounded-full bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800"
          >
            Cek izin &amp; perangkat mic
          </button>
          <button
            onClick={toggleMeter}
            className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-red-700 ring-1 ring-red-300"
          >
            {meterOn ? "⏹ Berhenti tes suara" : "🎚 Tes level suara (bicara untuk melihat meter)"}
          </button>
        </div>
        {diag.devices.length > 0 && (
          <div className="mt-3">
            <label className="text-sm font-medium text-stone-700">
              Perangkat input:
              <select
                value={selectedDevice}
                onChange={(e) => setSelectedDevice(e.target.value)}
                className="ml-2 rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-sm"
              >
                {diag.devices.map((d, i) => (
                  <option key={d.deviceId} value={d.deviceId}>
                    {d.label || `Mikrofon ${i + 1}`}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}
        {meterOn && (
          <div className="mt-3">
            <div className="h-3 overflow-hidden rounded-full bg-stone-200">
              <div
                className={`h-full ${micLevel > 60 ? "bg-green-500" : "bg-amber-500"}`}
                style={{ width: `${micLevel}%` }}
              />
            </div>
            <p className="mt-1 text-xs text-stone-500">
              Meter suara live: {micLevel}% — bicara normal sebaiknya menggerakkan meter ke 20–80%.
            </p>
          </div>
        )}
        {diag.error && (
          <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-700">{diag.error}</p>
        )}
      </section>

      {/* Mode mic */}
      <section className="rounded-2xl border border-red-100 bg-white p-5">
        <h2 className="text-lg font-bold text-stone-900">🎙️ Mode mic — ucapkan katanya</h2>
        {micWords.length === 0 ? (
          <>
            <p className="mt-1 text-sm text-stone-600">
              10 kata acak HSK {level}. Ucapkan kata yang tampil, lalu sistem
              membandingkan hasil dengar dengan kata target.
            </p>
            <button
              onClick={startMicMode}
              disabled={diag.supported === false}
              className="mt-3 rounded-full bg-red-700 px-5 py-2.5 font-semibold text-white hover:bg-red-800 disabled:opacity-40"
            >
              Mulai sesi mic (10 kata)
            </button>
            {diag.supported === false && (
              <p className="mt-2 text-sm text-red-700">
                Latihan pelafalan butuh Chrome di laptop/HP (izin mic). Di browser
                ini tidak tersedia.
              </p>
            )}
          </>
        ) : micDone ? (
          <div className="text-center">
            <p className="text-2xl font-extrabold text-stone-900">
              Skor mic: {micScore} / {micWords.length}
            </p>
            <p className="mt-1 text-sm text-stone-600">
              {micScore === micWords.length
                ? "Luar biasa! Pelafalanmu sudah sangat bagus. 🎉"
                : "Terus berlatih — dengarkan contoh dan tirukan nadanya."}
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <button
                onClick={startMicMode}
                className="rounded-full bg-red-700 px-5 py-2.5 font-semibold text-white hover:bg-red-800"
              >
                Ulangi sesi mic
              </button>
              <button
                onClick={() => setMicWords([])}
                className="rounded-full bg-white px-5 py-2.5 font-semibold text-red-700 ring-1 ring-red-300"
              >
                Selesai
              </button>
            </div>
          </div>
        ) : micTarget ? (
          <div className="mt-3 text-center">
            <p className="text-sm text-stone-500">
              Kata {micIdx + 1} dari {micWords.length} · Skor: {micScore}
            </p>
            <div className="mt-2 text-6xl font-bold">{micTarget.h}</div>
            <div className="mt-1 text-xl text-red-700">{micTarget.p}</div>
            <div className="text-stone-600">{micTarget.m}</div>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button
                onClick={() => speak(micTarget.h)}
                className="rounded-full bg-amber-100 px-4 py-2 font-medium text-amber-800 hover:bg-amber-200"
              >
                🔊 Dengarkan contoh
              </button>
              <button
                onClick={listenOnce}
                disabled={listening}
                className="rounded-full bg-red-700 px-5 py-2 font-semibold text-white hover:bg-red-800 disabled:opacity-60"
              >
                {listening ? "🎙️ Mendengarkan…" : "🎙️ Bicara"}
              </button>
            </div>
            {micError && (
              <p className="mx-auto mt-3 max-w-md rounded-xl bg-red-50 p-3 text-sm text-red-700">{micError}</p>
            )}
            {heard !== null && (
              <div className="mx-auto mt-3 max-w-md rounded-xl bg-stone-50 p-4 text-sm">
                <p>
                  Yang terdengar: <b className="text-lg">{heard || "(kosong)"}</b>
                </p>
                {normalizeHeard(heard) === normalizeHeard(micTarget.h) ? (
                  <p className="mt-1 font-bold text-green-700">Benar! ✓</p>
                ) : (
                  <p className="mt-1 font-bold text-red-700">
                    Belum tepat — yang benar: {micTarget.h} ({micTarget.p})
                  </p>
                )}
                <button
                  onClick={nextMicWord}
                  className="mt-3 rounded-full bg-red-700 px-5 py-2 font-semibold text-white hover:bg-red-800"
                >
                  {micIdx + 1 >= micWords.length ? "Lihat skor" : "Kata berikutnya →"}
                </button>
                <button
                  onClick={() => { setHeard(null); }}
                  className="ml-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-red-700 ring-1 ring-red-300"
                >
                  Coba lagi
                </button>
              </div>
            )}
          </div>
        ) : null}
      </section>

      {/* Mode tanpa mic */}
      <section className="rounded-2xl border border-red-100 bg-white p-5">
        <h2 className="text-lg font-bold text-stone-900">Tes Tanpa Mic</h2>
        <p className="mt-1 text-sm text-stone-600">
          Jujur saja: tanpa mikrofon, pelafalanmu tidak bisa dinilai. Mode ini
          melatih pendengaran dan nada — dengarkan, lalu jawab.
        </p>
        {!noMicMode ? (
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <button
              onClick={() => startNoMic("listen")}
              className="rounded-2xl border border-stone-200 p-4 text-left hover:border-red-400 hover:bg-red-50"
            >
              <div className="font-bold">👂 Dengarkan &amp; Pilih</div>
              <p className="mt-1 text-sm text-stone-600">Dengar kata, pilih pinyin yang benar. 10 soal.</p>
            </button>
            <button
              onClick={() => startNoMic("tone")}
              className="rounded-2xl border border-stone-200 p-4 text-left hover:border-red-400 hover:bg-red-50"
            >
              <div className="font-bold">🎵 Tebak Nada</div>
              <p className="mt-1 text-sm text-stone-600">Dengar kata, pilih nada 1–4 dari suku kata pertama. 10 soal.</p>
            </button>
            <button
              onClick={() => startNoMic("type")}
              className="rounded-2xl border border-stone-200 p-4 text-left hover:border-red-400 hover:bg-red-50"
            >
              <div className="font-bold">⌨️ Ketik Pinyin</div>
              <p className="mt-1 text-sm text-stone-600">Dengar kata, ketik pinyin tanpa nada. 10 soal.</p>
            </button>
          </div>
        ) : nmDone ? (
          <div className="mt-3 text-center">
            <p className="text-2xl font-extrabold text-stone-900">
              Skor: {nmScore} / {nmQuestions.length}
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <button
                onClick={() => startNoMic(noMicMode)}
                className="rounded-full bg-red-700 px-5 py-2.5 font-semibold text-white hover:bg-red-800"
              >
                Ulangi
              </button>
              <button
                onClick={() => setNoMicMode(null)}
                className="rounded-full bg-white px-5 py-2.5 font-semibold text-red-700 ring-1 ring-red-300"
              >
                Pilih mode lain
              </button>
            </div>
          </div>
        ) : nmQ ? (
          <div className="mt-3 text-center">
            <p className="text-sm text-stone-500">
              Soal {nmQi + 1} dari {nmQuestions.length} · Skor: {nmScore}
            </p>
            <button
              onClick={() => speak(nmQ.word.h)}
              className="mt-3 rounded-full bg-amber-100 px-5 py-2.5 font-semibold text-amber-800 hover:bg-amber-200"
            >
              🔊 Putar suara kata
            </button>
            {noMicMode === "listen" && (
              <p className="mt-2 text-sm text-stone-600">Pinyin mana yang kamu dengar?</p>
            )}
            {noMicMode === "tone" && (
              <p className="mt-2 text-sm text-stone-600">
                Nada berapa suku kata pertama kata ini? (1: datar, 2: naik, 3: turun-naik, 4: turun)
              </p>
            )}
            {noMicMode === "type" && (
              <p className="mt-2 text-sm text-stone-600">
                Ketik pinyin tanpa tanda nada (contoh: “ni hao”). Arti: {nmQ.word.m}
              </p>
            )}
            {noMicMode !== "type" ? (
              <div className="mx-auto mt-4 grid max-w-md gap-2">
                {nmQ.options.map((opt) => {
                  const isCorrect = opt === nmQ.answer;
                  const isPicked = nmPicked === opt;
                  return (
                    <button
                      key={opt}
                      disabled={nmPicked !== null}
                      onClick={() => answerNoMic(opt)}
                      className={`rounded-xl border px-4 py-3 text-left font-medium ${
                        nmPicked === null
                          ? "border-stone-300 hover:border-red-400 hover:bg-red-50"
                          : isCorrect
                            ? "border-green-500 bg-green-50 text-green-800"
                            : isPicked
                              ? "border-red-500 bg-red-50 text-red-800"
                              : "border-stone-200 text-stone-400"
                      }`}
                    >
                      {noMicMode === "tone" ? `Nada ${opt}` : opt}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="mx-auto mt-4 flex max-w-md gap-2">
                <input
                  value={nmTyped}
                  disabled={nmPicked !== null}
                  onChange={(e) => setNmTyped(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") submitTyped(); }}
                  placeholder="Ketik pinyin…"
                  className="flex-1 rounded-full border border-stone-300 px-4 py-2.5 outline-none focus:border-red-500"
                />
                <button
                  onClick={submitTyped}
                  disabled={nmPicked !== null || !nmTyped.trim()}
                  className="rounded-full bg-red-700 px-5 py-2.5 font-semibold text-white hover:bg-red-800 disabled:opacity-40"
                >
                  Jawab
                </button>
              </div>
            )}
            {nmPicked !== null && (
              <div className="mt-4">
                <p className="text-sm text-stone-600">
                  Jawaban benar: <b>{nmQ.word.h}</b> · {nmQ.word.p} · {nmQ.word.m}
                  {noMicMode === "tone" && ` · nada ${nmQ.answer}`}
                </p>
                <button
                  onClick={nextNoMic}
                  className="mt-3 rounded-full bg-red-700 px-6 py-2.5 font-semibold text-white hover:bg-red-800"
                >
                  {nmQi + 1 >= nmQuestions.length ? "Lihat skor" : "Soal berikutnya →"}
                </button>
              </div>
            )}
          </div>
        ) : null}
      </section>
    </div>
  );
}
