import { getContent, getLandingImages, getPosts, getSiteSettings } from "@/lib/admin";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  const content = await getContent();
  const [landingImages, posts, settings] = await Promise.all([
    getLandingImages(content.pictures),
    getPosts(),
    getSiteSettings(),
  ]);
  return Response.json({
    ...content,
    landingImages,
    posts: posts.filter((post) => post.published),
    settings,
  }, { headers: { "Cache-Control": "no-store" } });
}
