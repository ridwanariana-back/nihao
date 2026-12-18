/**
 * Helper client Auth.js — dipakai bersama oleh Header (logout) dan halaman
 * login (pilih Guest saat sesi Google masih aktif), supaya logikanya tidak
 * diduplikasi berantakan.
 */

const SESSION_URL = "/api/auth/session";

/** True kalau /api/auth/session masih mengembalikan sesi yang hidup. */
async function hasLiveSession(): Promise<boolean> {
  try {
    const res = await fetch(SESSION_URL, { cache: "no-store" });
    if (!res.ok) return false;
    const data: unknown = await res.json();
    const d = (data ?? {}) as { user?: unknown };
    return !!d.user;
  } catch {
    // Jaringan gagal: anggap sesi masih hidup (fail closed) — pemanggil
    // yang memutuskan apakah tetap mencoba lagi atau menyerah.
    return true;
  }
}

export interface SignOutVerifiedOptions {
  /** Maksimal percobaan signOut. Default 3. */
  attempts?: number;
  /** Timeout tiap percobaan signOut (ms). Default 8000. */
  perAttemptMs?: number;
}

/**
 * Logout Google yang TERVERIFIKASI.
 *
 * Penyebab temuan B: signOut() lama memakai Promise.race 3 detik + redirect
 * setelah hold 1100 ms — kalau POST signout lambat (cold start Vercel),
 * race + navigasi membatalkan fetch sebelum server memprosesnya, sehingga
 * cookie sesi Google tetap hidup dan akun Google "kembali" setelah masuk
 * sebagai Guest. Di sini kita TIDAK redirect sebelum /api/auth/session
 * terkonfirmasi kosong; kalau masih hidup, signOut diulang (maks 3x).
 *
 * @returns true kalau sesi terkonfirmasi hilang, false kalau setelah semua
 * percobaan sesi masih terkonfirmasi hidup (pemanggil JANGAN redirect
 * sementara sesi masih hidup — biarkan lapisan flag tamu yang melindungi).
 */
export async function signOutVerified(
  opts: SignOutVerifiedOptions = {},
): Promise<boolean> {
  const attempts = opts.attempts ?? 3;
  const perAttemptMs = opts.perAttemptMs ?? 8000;
  // Import dinamis supaya file ini tetap bisa dipakai dari komponen client
  // mana pun tanpa menarik next-auth di render server.
  const { signOut } = await import("next-auth/react");
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      await Promise.race([
        signOut({ redirect: false }),
        new Promise((resolve) => setTimeout(resolve, perAttemptMs)),
      ]);
    } catch {
      // signOut gagal — lanjut ke verifikasi, lalu ulangi bila perlu.
    }
    if (!(await hasLiveSession())) return true;
    // Masih hidup: jeda singkat sebelum percobaan berikutnya.
    if (attempt < attempts) {
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }
  return false;
}

/** Cek cepat (tanpa signOut) apakah sesi Google masih hidup. */
export async function isGoogleSessionAlive(): Promise<boolean> {
  return hasLiveSession();
}
