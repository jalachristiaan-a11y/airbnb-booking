import { NextResponse } from "next/server";
export const runtime = "nodejs";
export async function POST() { return NextResponse.json({ error: "Public administrator registration is disabled. Create the owner account using the secure server-side setup command." }, { status: 403 }); }
