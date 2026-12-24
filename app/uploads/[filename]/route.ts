import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const uploadDir = process.env.UPLOAD_DIR || path.join(process.cwd(), "public", "uploads");
const contentTypes: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };
export async function GET(_request: NextRequest, context: { params: Promise<{ filename: string }> }) {
  const { filename } = await context.params;
  if (!/^[a-f0-9-]+\.(jpg|png|webp)$/i.test(filename)) return new NextResponse("Not found", { status: 404 });
  try {
    const file = await readFile(path.join(uploadDir, filename));
    const ext = filename.split(".").pop() || "jpg";
    return new NextResponse(file, { headers: { "Content-Type": contentTypes[ext], "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" } });
  } catch { return new NextResponse("Not found", { status: 404 }); }
}
