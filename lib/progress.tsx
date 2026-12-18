"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useSession } from "next-auth/react";
import { useGuest } from "@/lib/guest";

export interface PronunciationSession {
  date: string;
  level: number;
  score: number;
  mode: string;
}

export interface UserProgress {
  memorized: string[];
  lessonsDone: string[];
  bestScores: Record<string, number>;
  pronunciationHistory: PronunciationSession[];
  lastPosition: { level: number; lesson: number; index: number } | null;
  displayName?: string;
  avatarUrl?: string;
}

export const EMPTY_PROGRESS: UserProgress = {
  memorized: [],
  lessonsDone: [],
  bestScores: {},
  pronunciationHistory: [],
  lastPosition: null,
};

const GUEST_PROGRESS_KEY = "nihao-guest-progress";

function sanitize(data: unknown): UserProgress {
  const d = (data ?? {}) as Partial<UserProgress>;
  return {
    ...EMPTY_PROGRESS,
    memorized: Array.isArray(d.memorized)
      ? d.memorized.filter((x) => typeof x === "string")
      : [],
    lessonsDone: Array.isArray(d.lessonsDone)
      ? d.lessonsDone.filter((x) => typeof x === "string")
      : [],
    bestScores:
      d.bestScores && typeof d.bestScores === "object"
        ? (d.bestScores as Record<string, number>)
        : {},
    pronunciationHistory: Array.isArray(d.pronunciationHistory)
      ? d.pronunciationHistory
      : [],
    lastPosition: d.lastPosition ?? null,
    displayName: typeof d.displayName === "string" ? d.displayName : undefined,
    avatarUrl: typeof d.avatarUrl === "string" ? d.avatarUrl : undefined,
  };
}

function readGuestProgress(): UserProgress {
  try {
    const raw = window.localStorage.getItem(GUEST_PROGRESS_KEY);
    if (!raw) return EMPTY_PROGRESS;
    return sanitize(JSON.parse(raw));
  } catch {
    return EMPTY_PROGRESS;
  }
}

interface ProgressCtx {
  progress: UserProgress;
  loaded: boolean;
  isGuestProgress: boolean;
  toggleMemorized: (hanzi: string) => void;
  markLessonDone: (level: number, lesson: number) => void;
  setBestScore: (key: string, score: number) => void;
  addPronunciation: (entry: PronunciationSession) => void;
  setLastPosition: (pos: { level: number; lesson: number; index: number }) => void;
  setProfile: (patch: { displayName?: string; avatarUrl?: string }) => void;
  resetProgress: () => Promise<void>;
}

const Ctx = createContext<ProgressCtx | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const { data: session, status } = useSession();
  const { isGuest, guestMode } = useGuest();
  const [progress, setProgress] = useState<UserProgress>(EMPTY_PROGRESS);
  const [loaded, setLoaded] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isGoogle = status === "authenticated" && !!session?.user;
  /**
   * Tamu menang (temuan B, lapis kedua): pengguna secara eksplisit memilih
   * Guest (flag nihao-guest-mode aktif + cookie tamu ada). Dalam keadaan
   * ini sesi Google yang tersisa TIDAK boleh menindih: jangan muat progres
   * Google, jangan simpan ke server, tampilkan sebagai tamu sepenuhnya.
   */
  const guestWins = isGuest && guestMode;

  // Muat progres: tamu (pilihan eksplisit) -> localStorage perangkat saja;
  // user Google -> server (/api/progress, Blob privat); belum login -> kosong.
  // Tamu TIDAK PERNAH memanggil /api/progress.
  useEffect(() => {
    if (status === "loading") return;
    if (guestWins) {
      // Sinkronisasi sekali saat status tamu diketahui: progres tamu hanya
      // ada di localStorage, jadi harus dibaca setelah mount (bukan saat render).
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setProgress(readGuestProgress());
      setLoaded(true);
      return;
    }
    if (isGoogle) {
      let cancelled = false;
      fetch("/api/progress")
        .then((r) => (r.ok ? r.json() : EMPTY_PROGRESS))
        .then((data) => {
          if (cancelled) return;
          setProgress(sanitize(data));
          setLoaded(true);
        })
        .catch(() => setLoaded(true));
      return () => {
        cancelled = true;
      };
    }
    if (isGuest) {
      // Sinkronisasi sekali saat status tamu diketahui: progres tamu hanya
      // ada di localStorage, jadi harus dibaca setelah mount (bukan saat render).
      setProgress(readGuestProgress());
      setLoaded(true);
      return;
    }
    setProgress(EMPTY_PROGRESS);
    setLoaded(true);
  }, [status, isGoogle, isGuest, guestWins]);

  const scheduleSave = useCallback(
    (next: UserProgress) => {
      if (guestWins) {
        // Tamu (pilihan eksplisit): simpan lokal saja, tanpa akses jaringan —
        // walau sesi Google kebetulan masih hidup.
        try {
          window.localStorage.setItem(
            GUEST_PROGRESS_KEY,
            JSON.stringify(next),
          );
        } catch {
          // penyimpanan penuh / diblokir — progres sesi tetap di memori
        }
        return;
      }
      if (isGoogle) {
        if (saveTimer.current) clearTimeout(saveTimer.current);
        saveTimer.current = setTimeout(() => {
          fetch("/api/progress", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(next),
          }).catch(() => {});
        }, 800);
        return;
      }
      if (isGuest) {
        // Tamu: simpan lokal saja, tanpa akses jaringan.
        try {
          window.localStorage.setItem(
            GUEST_PROGRESS_KEY,
            JSON.stringify(next),
          );
        } catch {
          // penyimpanan penuh / diblokir — progres sesi tetap di memori
        }
      }
    },
    [isGoogle, isGuest, guestWins],
  );

  const update = useCallback(
    (fn: (p: UserProgress) => UserProgress) => {
      setProgress((prev) => {
        const next = fn(prev);
        scheduleSave(next);
        return next;
      });
    },
    [scheduleSave],
  );

  const value = useMemo<ProgressCtx>(
    () => ({
      progress,
      loaded,
      isGuestProgress: guestWins || (isGuest && !isGoogle),
      toggleMemorized: (hanzi) =>
        update((p) => ({
          ...p,
          memorized: p.memorized.includes(hanzi)
            ? p.memorized.filter((h) => h !== hanzi)
            : [...p.memorized, hanzi],
        })),
      markLessonDone: (level, lesson) => {
        const key = `${level}-${lesson}`;
        update((p) =>
          p.lessonsDone.includes(key)
            ? p
            : { ...p, lessonsDone: [...p.lessonsDone, key] },
        );
      },
      setBestScore: (key, score) =>
        update((p) => ({
          ...p,
          bestScores: {
            ...p.bestScores,
            [key]: Math.max(p.bestScores[key] ?? 0, score),
          },
        })),
      addPronunciation: (entry) =>
        update((p) => ({
          ...p,
          pronunciationHistory: [entry, ...p.pronunciationHistory].slice(0, 50),
        })),
      setLastPosition: (pos) => update((p) => ({ ...p, lastPosition: pos })),
      setProfile: (patch) => update((p) => ({ ...p, ...patch })),
      resetProgress: async () => {
        if (guestWins) {
          try {
            window.localStorage.removeItem(GUEST_PROGRESS_KEY);
          } catch {
            // abaikan
          }
        } else if (isGoogle) {
          await fetch("/api/progress", { method: "DELETE" });
        } else if (isGuest) {
          try {
            window.localStorage.removeItem(GUEST_PROGRESS_KEY);
          } catch {
            // abaikan
          }
        }
        setProgress(EMPTY_PROGRESS);
      },
    }),
    [progress, loaded, update, isGoogle, isGuest, guestWins],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useProgress(): ProgressCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useProgress harus dipakai di dalam ProgressProvider");
  return ctx;
}
