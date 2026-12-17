import { NextResponse } from "next/server";
import { del, get, put } from "@vercel/blob";
import { auth } from "@/auth";
import { EMPTY_PROGRESS, type UserProgress } from "@/lib/progress";

function blobKey(sub: string) {
  return `users/${sub}.json`;
}

function sanitize(data: unknown): UserProgress {
  const d = (data ?? {}) as Partial<UserProgress>;
  return {
    memorized: Array.isArray(d.memorized) ? d.memorized.filter((x) => typeof x === "string") : [],
    lessonsDone: Array.isArray(d.lessonsDone) ? d.lessonsDone.filter((x) => typeof x === "string") : [],
    bestScores:
      d.bestScores && typeof d.bestScores === "object" ? (d.bestScores as Record<string, number>) : {},
    pronunciationHistory: Array.isArray(d.pronunciationHistory) ? d.pronunciationHistory : [],
    lastPosition: d.lastPosition ?? null,
    displayName: typeof d.displayName === "string" ? d.displayName : undefined,
    avatarUrl: typeof d.avatarUrl === "string" ? d.avatarUrl : undefined,
  };
}

export async function GET() {
  const session = await auth();
  const sub = (session?.user as { id?: string } | undefined)?.id;
  if (!session || !sub) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const res = await get(blobKey(sub), { access: "private", useCache: false });
    if (!res) return NextResponse.json(EMPTY_PROGRESS);
    const body = await new Response(res.stream).text();
    return NextResponse.json(sanitize(JSON.parse(body)));
  } catch {
    // File belum ada / token belum dikonfigurasi -> progres kosong
    return NextResponse.json(EMPTY_PROGRESS);
  }
}

export async function POST(req: Request) {
  const session = await auth();
  const sub = (session?.user as { id?: string } | undefined)?.id;
  if (!session || !sub) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const data = sanitize(await req.json());
    await put(blobKey(sub), JSON.stringify(data), {
      access: "private",
      contentType: "application/json",
      addRandomSuffix: false,
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Gagal menyimpan progres" },
      { status: 500 },
    );
  }
}

export async function DELETE() {
  const session = await auth();
  const sub = (session?.user as { id?: string } | undefined)?.id;
  if (!session || !sub) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    await del(blobKey(sub));
  } catch {
    // File mungkin belum ada — anggap sudah ter-reset
  }
  return NextResponse.json(EMPTY_PROGRESS);
}
