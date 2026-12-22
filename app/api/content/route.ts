import { getContent } from "@/lib/admin";
export const runtime = "nodejs";
export async function GET() { return Response.json(await getContent()); }
