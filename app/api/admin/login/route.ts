import { NextRequest, NextResponse } from "next/server";
import { configured, sessionToken, validCredentials } from "@/lib/admin";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function POST(request: NextRequest) {
  if (!(await configured())) return NextResponse.json({ error: "Create the owner account first." }, { status: 503 });
  const body = await request.json().catch(() => null);
  const username = typeof body?.username === "string" ? body.username : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!(await validCredentials(username, password))) return NextResponse.json({ error: "Incorrect username or password." }, { status: 401 });
  const response = NextResponse.json({ ok: true });
  response.cookies.set("owner_session", await sessionToken(), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 7 });
  return response;
}
