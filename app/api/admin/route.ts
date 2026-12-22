import { NextRequest, NextResponse } from "next/server";
import { getContent, getInquiries, setContent, updateInquiry, validSession } from "@/lib/admin";

export const runtime = "nodejs";
export async function GET(request: NextRequest) {
  if (!validSession(request.cookies.get("owner_session")?.value)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ content: await getContent(), inquiries: await getInquiries() });
}
export async function PATCH(request: NextRequest) {
  if (!validSession(request.cookies.get("owner_session")?.value)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json();
  if (body.type === "content") {
    const previous = await getContent();
    await setContent({ price: String(body.price ?? "").slice(0, 100), description: String(body.description ?? "").slice(0, 5000), pictures: previous.pictures });
    return NextResponse.json({ ok: true });
  }
  if (body.type === "status" && typeof body.id === "string" && ["new", "read", "contacted"].includes(body.status)) {
    return await updateInquiry(body.id, body.status) ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Inquiry not found." }, { status: 404 });
  }
  return NextResponse.json({ error: "Invalid request." }, { status: 400 });
}
