import { NextRequest, NextResponse } from "next/server";
import { getContent, getLandingImages, getPosts, getSiteSettings, saveLandingImages, saveSiteSettings, setContent, validSession } from "@/lib/admin";
import { LANDING_IMAGE_SLOTS, type LandingImages, type SiteSettings } from "@/lib/types";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
async function authorized(request: NextRequest) {
  return await validSession(request.cookies.get("owner_session")?.value);
}
export async function GET(request: NextRequest) {
  if (!(await authorized(request))) return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  const content = await getContent();
  const [landingImages, posts, settings] = await Promise.all([
    getLandingImages(content.pictures),
    getPosts(),
    getSiteSettings(),
  ]);
  return NextResponse.json({ content, landingImages, posts, settings }, { headers: { "Cache-Control": "no-store" } });
}
export async function PATCH(request: NextRequest) {
  if (!(await authorized(request))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  if (body.type === "content") {
    const previous = await getContent();
    await setContent({ price: String(body.price ?? "").slice(0, 100), description: String(body.description ?? "").slice(0, 5000), pictures: previous.pictures });
    return NextResponse.json({ ok: true });
  }
  if (body.type === "landingImages" && body.images && typeof body.images === "object" && !Array.isArray(body.images)) {
    const images = {} as LandingImages;
    for (const { key } of LANDING_IMAGE_SLOTS) {
      const source = body.images[key];
      if (typeof source !== "string" || (source !== "" && !isAllowedImage(source))) {
        return NextResponse.json({ error: "Choose an image from the gallery or clear the photo slot." }, { status: 400 });
      }
      images[key] = source;
    }
    await saveLandingImages(images);
    return NextResponse.json({ ok: true });
  }
  if (body.type === "settings" && typeof body.messengerUrl === "string" && typeof body.facebookUrl === "string") {
    const messengerUrl = safeUrl(body.messengerUrl, ["m.me"]);
    const facebookUrl = safeUrl(body.facebookUrl, ["facebook.com", "www.facebook.com"]);
    if (!messengerUrl || !facebookUrl) return NextResponse.json({ error: "Enter valid Messenger and Facebook profile links." }, { status: 400 });
    const settings: SiteSettings = { messengerUrl, facebookUrl };
    await saveSiteSettings(settings);
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ error: "Invalid request." }, { status: 400 });
}

function isAllowedImage(source: string) {
  if (/^\/images\/[A-Za-z0-9._/-]+$/.test(source) && !source.includes("..")) return true;
  if (source === "https://upload.wikimedia.org/wikipedia/commons/f/f6/Chocolate_Hills_of_Bohol.jpg") return true;
  try {
    const url = new URL(source);
    return url.protocol === "https:" && url.hostname === "res.cloudinary.com" && !url.username && !url.password;
  } catch {
    return false;
  }
}

function safeUrl(value: string, hosts: string[]) {
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" || !hosts.includes(url.hostname)) return null;
    return url.toString();
  } catch {
    return null;
  }
}
