import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { saveInquiry } from "@/lib/admin";
export const runtime = "nodejs";
export async function POST(request: NextRequest) {
  const value = await request.json().catch(() => null);
  if (!value || typeof value.name !== "string" || typeof value.message !== "string" || value.name.trim().length < 2 || value.message.trim().length < 3) return NextResponse.json({ error: "Please provide your name and inquiry." }, { status: 400 });
  await saveInquiry({ id: randomUUID(), name: value.name.trim().slice(0, 120), email: String(value.email ?? "").slice(0, 200), phone: String(value.phone ?? "").slice(0, 80), message: value.message.trim().slice(0, 3000), createdAt: new Date().toISOString(), status: "new" });
  return NextResponse.json({ ok: true }, { status: 201 });
}
