import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getPosts, savePosts, validSession } from "@/lib/admin";
import type { SitePost } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function authorized(request: NextRequest) {
  return validSession(request.cookies.get("owner_session")?.value);
}

function validImage(image: unknown): image is string {
  if (typeof image !== "string" || image === "") return image === "";
  if (/^\/images\/[A-Za-z0-9._/-]+$/.test(image) && !image.includes("..")) return true;
  try {
    const url = new URL(image);
    return url.protocol === "https:" && url.hostname === "res.cloudinary.com" && !url.username && !url.password;
  } catch {
    return false;
  }
}

function postInput(body: unknown): Omit<SitePost, "id" | "updatedAt"> | null {
  if (!body || typeof body !== "object") return null;
  const value = body as Record<string, unknown>;
  if (
    typeof value.title !== "string" ||
    typeof value.excerpt !== "string" ||
    typeof value.body !== "string" ||
    typeof value.published !== "boolean" ||
    !validImage(value.image)
  ) return null;
  const title = value.title.trim();
  const excerpt = value.excerpt.trim();
  const content = value.body.trim();
  if (!title || title.length > 120 || excerpt.length > 240 || content.length > 5000) return null;
  return { title, excerpt, body: content, image: value.image, published: value.published };
}

export async function GET(request: NextRequest) {
  if (!(await authorized(request))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ posts: await getPosts() }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest) {
  if (!(await authorized(request))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const post = postInput(await request.json().catch(() => null));
  if (!post) return NextResponse.json({ error: "Enter a title and valid post details." }, { status: 400 });
  const posts = await getPosts();
  const created: SitePost = { ...post, id: randomUUID(), updatedAt: new Date().toISOString() };
  await savePosts([created, ...posts]);
  return NextResponse.json({ ok: true, posts: [created, ...posts] });
}

export async function PATCH(request: NextRequest) {
  if (!(await authorized(request))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || typeof body.id !== "string") {
    return NextResponse.json({ error: "Choose a post to update." }, { status: 400 });
  }
  const post = postInput(body);
  if (!post) return NextResponse.json({ error: "Enter a title and valid post details." }, { status: 400 });
  const posts = await getPosts();
  if (!posts.some((item) => item.id === body.id)) return NextResponse.json({ error: "Post not found." }, { status: 404 });
  const updated = posts.map((item) => item.id === body.id
    ? { ...post, id: item.id, updatedAt: new Date().toISOString() }
    : item);
  await savePosts(updated);
  return NextResponse.json({ ok: true, posts: updated });
}

export async function DELETE(request: NextRequest) {
  if (!(await authorized(request))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body.id !== "string") return NextResponse.json({ error: "Choose a post to delete." }, { status: 400 });
  const posts = await getPosts();
  const remaining = posts.filter((post) => post.id !== body.id);
  if (remaining.length === posts.length) return NextResponse.json({ error: "Post not found." }, { status: 404 });
  await savePosts(remaining);
  return NextResponse.json({ ok: true, posts: remaining });
}
