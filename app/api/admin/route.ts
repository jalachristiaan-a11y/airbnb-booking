import { NextRequest, NextResponse } from "next/server";
import { getContent, setContent, validSession } from "@/lib/admin";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
async function authorized(request: NextRequest) {
  return await validSession(request.cookies.get("owner_session")?.value);
}
export async function GET(request: NextRequest) {
  if (!(await authorized(request))) return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  return NextResponse.json({ content: await getContent() }, { headers: { "Cache-Control": "no-store" } });
}
export async function PATCH(request: NextRequest) {
  if (!(await authorized(request))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (!body || body.type !== "content") return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const previous = await getContent();
  await setContent({ price: String(body.price ?? "").slice(0, 100), description: String(body.description ?? "").slice(0, 5000), pictures: previous.pictures });
  return NextResponse.json({ ok: true });
}
