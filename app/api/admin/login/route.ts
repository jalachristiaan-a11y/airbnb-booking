import { NextRequest, NextResponse } from "next/server";
import { configured, sessionToken, validPassword } from "@/lib/admin";

export async function POST(request: NextRequest) {
  if (!configured()) return NextResponse.json({ error: "Admin login is not configured. Set ADMIN_PASSWORD and ADMIN_SESSION_SECRET." }, { status: 503 });
  const { password } = await request.json().catch(() => ({ password: "" }));
  if (!validPassword(typeof password === "string" ? password : "")) return NextResponse.json({ error: "Incorrect password." }, { status: 401 });
  const response = NextResponse.json({ ok: true });
  response.cookies.set("owner_session", sessionToken(), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 7 });
  return response;
}
