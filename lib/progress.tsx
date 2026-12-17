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

interface ProgressCtx {
  progress: UserProgress;
  loaded: boolean;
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
  const [progress, setProgress] = useState<UserProgress>(EMPTY_PROGRESS);
  const [loaded, setLoaded] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const progressRef = useRef(progress);
  progressRef.current = progress;

  useEffect(() => {
    let cancelled = false;
    fetch("/api/progress")
      .then((r) => (r.ok ? r.json() : EMPTY_PROGRESS))
      .then((data) => {
        if (cancelled) return;
        setProgress({ ...EMPTY_PROGRESS, ...data });
        setLoaded(true);
      })
      .catch(() => setLoaded(true));
    return () => {
      cancelled = true;
    };
  }, []);

  const scheduleSave = useCallback((next: UserProgress) => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
      }).catch(() => {});
    }, 800);
  }, []);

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
        await fetch("/api/progress", { method: "DELETE" });
        setProgress(EMPTY_PROGRESS);
      },
    }),
    [progress, loaded, update],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useProgress(): ProgressCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useProgress harus dipakai di dalam ProgressProvider");
  return ctx;
}
