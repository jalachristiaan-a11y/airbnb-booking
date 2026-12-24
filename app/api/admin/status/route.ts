import { NextResponse } from "next/server";
import { configured } from "@/lib/admin";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() { return NextResponse.json({ configured: await configured() }, { headers: { "Cache-Control": "no-store" } }); }
