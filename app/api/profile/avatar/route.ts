import { NextResponse } from "next/server";
import { del, put } from "@vercel/blob";
import { auth } from "@/auth";
import { EMPTY_PROGRESS, type UserProgress } from "@/lib/progress";

const MAX_BYTES = 5 * 1024 * 1024;

// Foto avatar harus BISA diakses publik (ditampilkan di header), jadi disimpan
// di store Blob publik (nihao-word-images), BUKAN di store privat progres:
// Vercel Blob melarang put public di store privat dan put private di store publik.
const IMAGES_TOKEN = process.env.BLOB_IMAGES_READ_WRITE_TOKEN;

export async function POST(req: Request) {
  const session = await auth();
  const sub = (session?.user as { id?: string } | undefined)?.id;
  if (!session || !sub) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!IMAGES_TOKEN) {
    // Kode error saja — pesan tampilnya dipetakan client lewat i18n
    // (profil.avatarErrBlobToken), supaya tidak bocor bahasa Indonesia
    // saat mode EN.
    return NextResponse.json({ error: "blob_token_missing" }, { status: 500 });
  }

  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "no_file" }, { status: 400 });
  }
  if (!file.type.startsWith("image/")) {
    return NextResponse.json({ error: "not_image" }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "too_big" }, { status: 400 });
  }

  try {
    // Baca avatar lama dari progres user, agar bisa dihapus setelah diganti
    let oldAvatar: string | undefined;
    try {
      const { get } = await import("@vercel/blob");
      const res = await get(`users/${sub}.json`, { access: "private", useCache: false });
      if (res) {
        const body = await new Response(res.stream).text();
        const data = JSON.parse(body) as Partial<UserProgress>;
        oldAvatar = typeof data.avatarUrl === "string" ? data.avatarUrl : undefined;
      }
    } catch {
      // Abaikan — progres mungkin belum ada
    }

    const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const blob = await put(`avatars/${sub}-${Date.now()}.${ext}`, file, {
      access: "public",
      contentType: file.type,
      addRandomSuffix: false,
      token: IMAGES_TOKEN,
    });

    // Hapus foto lama dari Blob (replace, jangan menumpuk)
    if (oldAvatar && oldAvatar !== blob.url) {
      try {
        await del(oldAvatar, { token: IMAGES_TOKEN });
      } catch {
        // Foto lama mungkin sudah tidak ada — lanjutkan
      }
    }

    // Simpan URL avatar baru ke progres user
    try {
      const { get } = await import("@vercel/blob");
      const res = await get(`users/${sub}.json`, { access: "private", useCache: false });
      const current: UserProgress = res
        ? { ...EMPTY_PROGRESS, ...(JSON.parse(await new Response(res.stream).text()) as Partial<UserProgress>) }
        : { ...EMPTY_PROGRESS };
      await put(`users/${sub}.json`, JSON.stringify({ ...current, avatarUrl: blob.url }), {
        access: "private",
        contentType: "application/json",
        addRandomSuffix: false,
      });
    } catch {
      // Progres gagal disimpan — URL tetap dikembalikan ke client,
      // hook useProgress akan menyimpannya lewat /api/progress
    }

    return NextResponse.json({ url: blob.url });
  } catch {
    // Jangan bocorkan pesan error server mentah ke client.
    return NextResponse.json({ error: "upload_failed" }, { status: 500 });
  }
}
