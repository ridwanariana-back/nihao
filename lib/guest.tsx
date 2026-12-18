"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export const GUEST_COOKIE = "nihao-guest";
const GUEST_ID_KEY = "nihao-guest-id";
const GUEST_NAME_KEY = "nihao-guest-name";

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const m = document.cookie.match(
    new RegExp(`(?:^|; )${name}=([^;]*)`),
  );
  return m ? decodeURIComponent(m[1]) : null;
}

function randomId(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return `guest-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }
}

interface GuestCtx {
  isGuest: boolean;
  guestId: string | null;
  guestName: string;
  setGuestName: (name: string) => void;
  enterGuest: () => void;
  exitGuest: () => void;
}

const Ctx = createContext<GuestCtx | null>(null);

export function GuestProvider({ children }: { children: ReactNode }) {
  const [guestId, setGuestId] = useState<string | null>(null);
  const [guestName, setGuestNameState] = useState("");

  // Baca sesi tamu sekali setelah mount: cookie/localStorage hanya ada di browser.
  useEffect(() => {
    const cookieId = readCookie(GUEST_COOKIE);
    const storedId =
      window.localStorage.getItem(GUEST_ID_KEY) ?? undefined;
    // Cookie adalah sumber kebenaran untuk proxy/middleware; localStorage
    // hanya cadangan. Kalau cookie hilang, sesi tamu dianggap berakhir.
    if (cookieId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setGuestId(cookieId);
      if (storedId !== cookieId) {
        window.localStorage.setItem(GUEST_ID_KEY, cookieId);
      }
    } else {
      setGuestId(null);
      window.localStorage.removeItem(GUEST_ID_KEY);
    }
    setGuestNameState(window.localStorage.getItem(GUEST_NAME_KEY) ?? "");
  }, []);

  const enterGuest = useCallback(() => {
    const id = randomId();
    document.cookie = `${GUEST_COOKIE}=${id}; path=/; max-age=31536000; SameSite=Lax`;
    window.localStorage.setItem(GUEST_ID_KEY, id);
    setGuestId(id);
  }, []);

  const exitGuest = useCallback(() => {
    document.cookie = `${GUEST_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
    window.localStorage.removeItem(GUEST_ID_KEY);
    window.localStorage.removeItem(GUEST_NAME_KEY);
    window.localStorage.removeItem("nihao-guest-progress");
    setGuestId(null);
    setGuestNameState("");
  }, []);

  const setGuestName = useCallback((name: string) => {
    setGuestNameState(name);
    if (name.trim()) {
      window.localStorage.setItem(GUEST_NAME_KEY, name.trim());
    } else {
      window.localStorage.removeItem(GUEST_NAME_KEY);
    }
  }, []);

  const value = useMemo<GuestCtx>(
    () => ({
      isGuest: guestId !== null,
      guestId,
      guestName,
      setGuestName,
      enterGuest,
      exitGuest,
    }),
    [guestId, guestName, setGuestName, enterGuest, exitGuest],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useGuest(): GuestCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useGuest harus dipakai di dalam GuestProvider");
  return ctx;
}
