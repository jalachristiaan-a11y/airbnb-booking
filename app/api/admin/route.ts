import { NextRequest, NextResponse } from "next/server";
import { getContent, getInquiries, getLandingPageContent, saveLandingPageContent, setContent, updateInquiry, validSession } from "@/lib/admin";
import { LANDING_IMAGE_SLOTS, type LandingPageContent } from "@/lib/types";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
async function authorized(request: NextRequest) {
  return await validSession(request.cookies.get("owner_session")?.value);
}
export async function GET(request: NextRequest) {
  if (!(await authorized(request))) return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  const [content, inquiries, landingPageContent] = await Promise.all([getContent(), getInquiries(), getLandingPageContent()]);
  return NextResponse.json({ content, inquiries, landingPageContent }, { headers: { "Cache-Control": "no-store" } });
}
export async function PATCH(request: NextRequest) {
  if (!(await authorized(request))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  if (body.type === "status" && typeof body.id === "string" && ["new", "read", "contacted"].includes(body.status)) {
    return await updateInquiry(body.id, body.status) ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Inquiry not found." }, { status: 404 });
  }
  if (body.type === "landingPageContent") {
    const landingPageContent = validateLandingPageContent(body.landingPageContent);
    if (!landingPageContent) return NextResponse.json({ error: "Some landing page edits are invalid. Review the fields and try again." }, { status: 400 });
    await saveLandingPageContent(landingPageContent);
    return NextResponse.json({ ok: true });
  }
  if (body.type !== "content") return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const previous = await getContent();
  await setContent({ price: String(body.price ?? "").slice(0, 100), description: String(body.description ?? "").slice(0, 5000), pictures: previous.pictures });
  return NextResponse.json({ ok: true });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function readStringMap(value: unknown, maxLength: number, allowedKeys?: Set<string>) {
  if (!isRecord(value) || Object.keys(value).length > 200) return null;
  const result: Record<string, string> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (
      key.length > 120 || !/^[a-z0-9._-]+$/.test(key) ||
      (allowedKeys && !allowedKeys.has(key)) ||
      typeof entry !== "string" || entry.length > maxLength
    ) return null;
    result[key] = entry;
  }
  return result;
}

function isAllowedImage(source: string) {
  if (!source) return true;
  if (/^\/images\/[A-Za-z0-9._/-]+$/.test(source) && !source.includes("..")) return true;
  try {
    const url = new URL(source);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}

function isAllowedLink(value: string) {
  if (!value) return true;
  if (value.startsWith("#")) return true;
  if (value.startsWith("/") && !value.startsWith("//")) return !value.includes("\\");
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}

function validateLandingPageContent(value: unknown): LandingPageContent | null {
  if (!isRecord(value)) return null;
  const imageKeys = new Set<string>(LANDING_IMAGE_SLOTS.map(({ key }) => key));
  const text = readStringMap(value.text, 4000);
  const links = readStringMap(value.links, 2048);
  const images = readStringMap(value.images, 2048, imageKeys);
  const imageAlts = readStringMap(value.imageAlts, 500, imageKeys);
  if (!text || !links || !images || !imageAlts) return null;
  if (Object.values(images).some((source) => !isAllowedImage(source))) return null;
  if (Object.values(links).some((href) => !isAllowedLink(href))) return null;
  return { text, links, images, imageAlts };
}
