import { getContent } from "@/lib/admin";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  return Response.json(await getContent(), { headers: { "Cache-Control": "no-store" } });
}
