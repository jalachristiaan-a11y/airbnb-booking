import { getContent, getLandingPageContent } from "@/lib/admin";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  const [content, landingPageContent] = await Promise.all([getContent(), getLandingPageContent()]);
  return Response.json({ ...content, landingPageContent }, { headers: { "Cache-Control": "no-store" } });
}
