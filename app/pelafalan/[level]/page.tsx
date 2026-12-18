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
  wordMeaning,
  wordsByLevel,
  type Word,
} from "@/lib/vocab";
import { speak } from "@/lib/speech";
import { useProgress } from "@/lib/progress";
import { fmt, useLang } from "@/lib/i18n";

type NoMicMode = "listen" | "tone" | "type";

/** Status izin mic bertipe — jangan pernah simpan string bahasa di sini. */
export type MicPermission = "unchecked" | "granted" | "denied" | "prompt";

interface MicDiag {
  supported: boolean | null;
  permission: MicPermission;
  devices: MediaDeviceInfo[];
  error: string | null;
}

export default function PelafalanLevelPage() {
  const params = useParams();
  const level = Number(params.level);
  const { addPronunciation } = useProgress();
  const { t, lang } = useLang();

  const pool = useMemo(
    () => (Number.isInteger(level) && level >= 1 && level <= 6 ? wordsByLevel(level) : []),
    [level],
  );

  // ---------- Diagnostik mic ----------
  const [diag, setDiag] = useState<MicDiag>({
    supported: null,
    permission: "unchecked",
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
        // Permissions API mengembalikan "granted" | "denied" | "prompt" —
        // petakan ke state bertipe yang sama (nilai lain -> "unchecked").
        const mapped: MicPermission =
          res.state === "granted"
            ? "granted"
            : res.state === "denied"
              ? "denied"
              : res.state === "prompt"
                ? "prompt"
                : "unchecked";
        setDiag((d) => ({ ...d, permission: mapped }));
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((tr) => tr.stop());
      setDiag((d) => ({ ...d, permission: "granted", error: null }));
      const devices = await navigator.mediaDevices.enumerateDevices();
      const inputs = devices.filter((d) => d.kind === "audioinput");
      setDiag((d) => ({ ...d, devices: inputs }));
      if (inputs[0]) setSelectedDevice(inputs[0].deviceId);
    } catch (e) {
      const err = e as DOMException;
      let msg = t.pelafalan.micCantAccess;
      if (err?.name === "NotAllowedError") msg = t.pelafalan.micDenied;
      else if (err?.name === "NotFoundError") msg = t.pelafalan.micNotFound;
      else if (err?.name === "NotSupportedError") msg = t.pelafalan.micNotSupported;
      setDiag((d) => ({ ...d, permission: "denied", error: msg }));
    }
  }, [t]);

  // Diagnostik mic sekali saat mount.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    checkSupport();
    return () => {
      if (meterRafRef.current) cancelAnimationFrame(meterRafRef.current);
      meterStreamRef.current?.getTracks().forEach((tr) => tr.stop());
    };
  }, [checkSupport]);

  async function toggleMeter() {
    if (meterOn) {
      setMeterOn(false);
      setMicLevel(0);
      if (meterRafRef.current) cancelAnimationFrame(meterRafRef.current);
      meterStreamRef.current?.getTracks().forEach((tr) => tr.stop());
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
            ? t.pelafalan.micDeniedShort
            : t.pelafalan.micCantOpen,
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
      setMicError(t.pelafalan.needChromeMic);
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
        setMicError(t.pelafalan.micDenied);
      } else if (e.error === "no-speech") {
        setMicError(t.pelafalan.noSpeech);
      } else if (e.error === "audio-capture") {
        setMicError(t.pelafalan.micBusy);
      } else {
        setMicError(fmt(t.pelafalan.recogFailed, { e: e.error }));
      }
    };
    recog.onend = () => setListening(false);
    try {
      recog.start();
    } catch {
      setListening(false);
      setMicError(t.pelafalan.recogCantStart);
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
        const others = [1, 2, 3, 4].filter((tr) => tr !== tone);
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
          {t.common.allLevels}
        </Link>
        <h1 className="mt-1 text-2xl font-extrabold text-stone-900">
          {fmt(t.pelafalan.levelTitle, { level })}
        </h1>
      </div>

      {/* Diagnostik mic */}
      <section className="rounded-2xl border border-red-100 bg-white p-5">
        <h2 className="text-lg font-bold text-stone-900">{t.pelafalan.diagTitle}</h2>
        <div className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
          <div className="rounded-xl bg-stone-50 p-3">
            <span className="font-medium">{t.pelafalan.supportLabel}</span>
            {diag.supported === null
              ? t.pelafalan.checking
              : diag.supported
                ? t.pelafalan.supported
                : t.pelafalan.notSupported}
          </div>
          <div className="rounded-xl bg-stone-50 p-3">
            <span className="font-medium">{t.pelafalan.permissionLabel}</span>
            {diag.permission === "granted"
              ? t.pelafalan.allowed
              : diag.permission === "denied"
                ? t.pelafalan.denied
                : diag.permission === "prompt"
                  ? t.pelafalan.prompt
                  : t.pelafalan.notChecked}
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            onClick={checkPermission}
            className="rounded-full bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800"
          >
            {t.pelafalan.checkPerm}
          </button>
          <button
            onClick={toggleMeter}
            className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-red-700 ring-1 ring-red-300"
          >
            {meterOn ? t.pelafalan.stopTest : t.pelafalan.testLevel}
          </button>
        </div>
        {diag.devices.length > 0 && (
          <div className="mt-3">
            <label className="text-sm font-medium text-stone-700">
              {t.pelafalan.inputDevice}
              <select
                value={selectedDevice}
                onChange={(e) => setSelectedDevice(e.target.value)}
                className="ml-2 rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-sm"
              >
                {diag.devices.map((d, i) => (
                  <option key={d.deviceId} value={d.deviceId}>
                    {d.label || fmt(t.pelafalan.micN, { n: i + 1 })}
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
              {fmt(t.pelafalan.liveMeter, { n: micLevel })}
            </p>
          </div>
        )}
        {diag.error && (
          <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-700">{diag.error}</p>
        )}
      </section>

      {/* Mode mic */}
      <section className="rounded-2xl border border-red-100 bg-white p-5">
        <h2 className="text-lg font-bold text-stone-900">{t.pelafalan.micModeTitle}</h2>
        {micWords.length === 0 ? (
          <>
            <p className="mt-1 text-sm text-stone-600">
              {fmt(t.pelafalan.micModeDesc, { level })}
            </p>
            <button
              onClick={startMicMode}
              disabled={diag.supported === false}
              className="mt-3 rounded-full bg-red-700 px-5 py-2.5 font-semibold text-white hover:bg-red-800 disabled:opacity-40"
            >
              {t.pelafalan.startMic}
            </button>
            {diag.supported === false && (
              <p className="mt-2 text-sm text-red-700">{t.pelafalan.needChrome}</p>
            )}
          </>
        ) : micDone ? (
          <div className="text-center">
            <p className="text-2xl font-extrabold text-stone-900">
              {fmt(t.pelafalan.micScore, { s: micScore, total: micWords.length })}
            </p>
            <p className="mt-1 text-sm text-stone-600">
              {micScore === micWords.length
                ? t.pelafalan.micPerfect
                : t.pelafalan.micKeepGoing}
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <button
                onClick={startMicMode}
                className="rounded-full bg-red-700 px-5 py-2.5 font-semibold text-white hover:bg-red-800"
              >
                {t.pelafalan.repeatMic}
              </button>
              <button
                onClick={() => setMicWords([])}
                className="rounded-full bg-white px-5 py-2.5 font-semibold text-red-700 ring-1 ring-red-300"
              >
                {t.pelafalan.finish}
              </button>
            </div>
          </div>
        ) : micTarget ? (
          <div className="mt-3 text-center">
            <p className="text-sm text-stone-500">
              {fmt(t.pelafalan.wordOf, { i: micIdx + 1, total: micWords.length, s: micScore })}
            </p>
            <div className="mt-2 text-6xl font-bold">{micTarget.h}</div>
            <div className="mt-1 text-xl text-red-700">{micTarget.p}</div>
            <div className="text-stone-600">{wordMeaning(micTarget, lang)}</div>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button
                onClick={() => speak(micTarget.h)}
                className="rounded-full bg-amber-100 px-4 py-2 font-medium text-amber-800 hover:bg-amber-200"
              >
                {t.pelafalan.listenExample}
              </button>
              <button
                onClick={listenOnce}
                disabled={listening}
                className="rounded-full bg-red-700 px-5 py-2 font-semibold text-white hover:bg-red-800 disabled:opacity-60"
              >
                {listening ? t.pelafalan.listening : t.pelafalan.speak}
              </button>
            </div>
            {micError && (
              <p className="mx-auto mt-3 max-w-md rounded-xl bg-red-50 p-3 text-sm text-red-700">{micError}</p>
            )}
            {heard !== null && (
              <div className="mx-auto mt-3 max-w-md rounded-xl bg-stone-50 p-4 text-sm">
                <p>
                  {fmt(t.pelafalan.heard, { h: heard || t.pelafalan.empty })}
                </p>
                {normalizeHeard(heard) === normalizeHeard(micTarget.h) ? (
                  <p className="mt-1 font-bold text-green-700">{t.pelafalan.correct}</p>
                ) : (
                  <p className="mt-1 font-bold text-red-700">
                    {fmt(t.pelafalan.notCorrect, { h: micTarget.h, p: micTarget.p })}
                  </p>
                )}
                <button
                  onClick={nextMicWord}
                  className="mt-3 rounded-full bg-red-700 px-5 py-2 font-semibold text-white hover:bg-red-800"
                >
                  {micIdx + 1 >= micWords.length ? t.pelafalan.viewScore : t.pelafalan.nextWord}
                </button>
                <button
                  onClick={() => { setHeard(null); }}
                  className="ml-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-red-700 ring-1 ring-red-300"
                >
                  {t.pelafalan.tryAgain}
                </button>
              </div>
            )}
          </div>
        ) : null}
      </section>

      {/* Mode tanpa mic */}
      <section className="rounded-2xl border border-red-100 bg-white p-5">
        <h2 className="text-lg font-bold text-stone-900">{t.pelafalan.noMicTitle}</h2>
        <p className="mt-1 text-sm text-stone-600">{t.pelafalan.noMicDesc}</p>
        {!noMicMode ? (
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <button
              onClick={() => startNoMic("listen")}
              className="rounded-2xl border border-stone-200 p-4 text-left hover:border-red-400 hover:bg-red-50"
            >
              <div className="font-bold">{t.pelafalan.listenChoose}</div>
              <p className="mt-1 text-sm text-stone-600">{t.pelafalan.listenChooseDesc}</p>
            </button>
            <button
              onClick={() => startNoMic("tone")}
              className="rounded-2xl border border-stone-200 p-4 text-left hover:border-red-400 hover:bg-red-50"
            >
              <div className="font-bold">{t.pelafalan.guessTone}</div>
              <p className="mt-1 text-sm text-stone-600">{t.pelafalan.guessToneDesc}</p>
            </button>
            <button
              onClick={() => startNoMic("type")}
              className="rounded-2xl border border-stone-200 p-4 text-left hover:border-red-400 hover:bg-red-50"
            >
              <div className="font-bold">{t.pelafalan.typePinyin}</div>
              <p className="mt-1 text-sm text-stone-600">{t.pelafalan.typePinyinDesc}</p>
            </button>
          </div>
        ) : nmDone ? (
          <div className="mt-3 text-center">
            <p className="text-2xl font-extrabold text-stone-900">
              {fmt(t.pelafalan.scoreOutOf, { s: nmScore, total: nmQuestions.length })}
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <button
                onClick={() => startNoMic(noMicMode)}
                className="rounded-full bg-red-700 px-5 py-2.5 font-semibold text-white hover:bg-red-800"
              >
                {t.pelafalan.repeat}
              </button>
              <button
                onClick={() => setNoMicMode(null)}
                className="rounded-full bg-white px-5 py-2.5 font-semibold text-red-700 ring-1 ring-red-300"
              >
                {t.pelafalan.chooseOther}
              </button>
            </div>
          </div>
        ) : nmQ ? (
          <div className="mt-3 text-center">
            <p className="text-sm text-stone-500">
              {fmt(t.pelafalan.questionOf, { q: nmQi + 1, total: nmQuestions.length, s: nmScore })}
            </p>
            <button
              onClick={() => speak(nmQ.word.h)}
              className="mt-3 rounded-full bg-amber-100 px-5 py-2.5 font-semibold text-amber-800 hover:bg-amber-200"
            >
              {t.pelafalan.playWord}
            </button>
            {noMicMode === "listen" && (
              <p className="mt-2 text-sm text-stone-600">{t.pelafalan.whichPinyinHeard}</p>
            )}
            {noMicMode === "tone" && (
              <p className="mt-2 text-sm text-stone-600">{t.pelafalan.whichTone}</p>
            )}
            {noMicMode === "type" && (
              <p className="mt-2 text-sm text-stone-600">
                {fmt(t.pelafalan.typePrompt, { m: wordMeaning(nmQ.word, lang) })}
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
                      {noMicMode === "tone" ? fmt(t.pelafalan.toneLabel, { n: opt }) : opt}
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
                  placeholder={t.pelafalan.typePlaceholder}
                  className="flex-1 rounded-full border border-stone-300 px-4 py-2.5 outline-none focus:border-red-500"
                />
                <button
                  onClick={submitTyped}
                  disabled={nmPicked !== null || !nmTyped.trim()}
                  className="rounded-full bg-red-700 px-5 py-2.5 font-semibold text-white hover:bg-red-800 disabled:opacity-40"
                >
                  {t.pelafalan.answer}
                </button>
              </div>
            )}
            {nmPicked !== null && (
              <div className="mt-4">
                <p className="text-sm text-stone-600">
                  {fmt(t.pelafalan.correctAnswerIs, {
                    h: nmQ.word.h,
                    p: nmQ.word.p,
                    m: wordMeaning(nmQ.word, lang),
                  })}
                  {noMicMode === "tone" && fmt(t.pelafalan.toneN, { n: nmQ.answer })}
                </p>
                <button
                  onClick={nextNoMic}
                  className="mt-3 rounded-full bg-red-700 px-6 py-2.5 font-semibold text-white hover:bg-red-800"
                >
                  {nmQi + 1 >= nmQuestions.length ? t.pelafalan.viewScore : t.pelafalan.nextWord}
                </button>
              </div>
            )}
          </div>
        ) : null}
      </section>
    </div>
  );
}
