import { randomUUID } from "node:crypto";
import { mkdir, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { getContent, setContent, validSession } from "@/lib/admin";
export const runtime = "nodejs";
const types: Record<string, string> = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" };
export async function POST(request: NextRequest) {
  if (!validSession(request.cookies.get("owner_session")?.value)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const file = (await request.formData()).get("picture");
  if (!(file instanceof File) || !types[file.type] || file.size > 8 * 1024 * 1024) return NextResponse.json({ error: "Choose a JPG, PNG, or WebP image up to 8 MB." }, { status: 400 });
  const filename = `${randomUUID()}${types[file.type]}`; const dir = path.join(process.cwd(), "public", "uploads");
  await mkdir(dir, { recursive: true }); await writeFile(path.join(dir, filename), Buffer.from(await file.arrayBuffer()));
  const content = await getContent(); content.pictures.unshift(`/uploads/${filename}`); await setContent(content);
  return NextResponse.json({ ok: true, pictures: content.pictures });
}
export async function DELETE(request: NextRequest) {
  if (!validSession(request.cookies.get("owner_session")?.value)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { src } = await request.json(); const content = await getContent();
  if (typeof src !== "string" || !/^\/uploads\/[a-z0-9-]+\.(jpg|png|webp)$/i.test(src)) return NextResponse.json({ error: "Invalid picture." }, { status: 400 });
  content.pictures = content.pictures.filter((item) => item !== src); await setContent(content);
  await unlink(path.join(process.cwd(), "public", src.slice(1))).catch(() => undefined);
  return NextResponse.json({ ok: true, pictures: content.pictures });
}
