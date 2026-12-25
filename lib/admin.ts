import { createHmac, randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { sql } from "@/lib/db";
import { DEFAULT_LANDING_IMAGES, DEFAULT_SITE_SETTINGS, LANDING_IMAGE_SLOTS, type LandingImages, type SiteContent, type SitePost, type SiteSettings } from "@/lib/types";
const scrypt = promisify(scryptCallback);
type AdminRow = { id: number; username: string; salt: string; password_hash: string };
export async function configured() { const rows = await sql`SELECT id FROM admins LIMIT 1`; return rows.length > 0; }
export async function createAdminAccount(username: string, email: string, password: string) {
  const salt = randomBytes(16).toString("hex");
  const passwordHash = (await scrypt(password, salt, 64)) as Buffer;
  try {
    const rows = await sql`INSERT INTO admins (username,email,salt,password_hash) SELECT ${username},${email},${salt},${passwordHash.toString("hex")} WHERE NOT EXISTS (SELECT 1 FROM admins) RETURNING id`;
    return rows.length === 1;
  } catch (error) { throw error; }
}
export async function validCredentials(username: string, password: string) {
  const rows = await sql`SELECT id, username, salt, password_hash FROM admins WHERE LOWER(username)=LOWER(${username.trim()}) LIMIT 1` as AdminRow[];
  const admin = rows[0]; if (!admin) return false;
  const actual = (await scrypt(password, admin.salt, 64)) as Buffer; const expected = Buffer.from(admin.password_hash, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
export async function sessionToken() {
  const secret = process.env.ADMIN_SESSION_SECRET; if (!secret || secret.length < 32) throw new Error("ADMIN_SESSION_SECRET must contain at least 32 characters.");
  return createHmac("sha256", secret).update("bohol-royal-palm-owner-session").digest("hex");
}
export async function validSession(value?: string) {
  if (!value || !(await configured())) return false; const expected = await sessionToken(); const a = Buffer.from(value); const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a,b);
}
export async function getContent(): Promise<SiteContent> {
  const [content, pictures] = await Promise.all([sql`SELECT price, description FROM site_content WHERE id=1`, sql`SELECT secure_url FROM gallery_images ORDER BY position ASC, id DESC`]);
  const row = content[0] as {price:string;description:string}|undefined;
  return { price: row?.price ?? "", description: row?.description ?? "", pictures: (pictures as Array<{ secure_url: string }>).map((picture) => picture.secure_url) };
}
export async function setContent(value: SiteContent) {
  await sql`INSERT INTO site_content (id,price,description) VALUES (1,${value.price},${value.description}) ON CONFLICT (id) DO UPDATE SET price=EXCLUDED.price, description=EXCLUDED.description, updated_at=NOW()`;
}
export async function addGalleryImage(publicId: string, secureUrl: string) {
  await sql`INSERT INTO gallery_images (public_id,secure_url,position) VALUES (${publicId},${secureUrl},0)`;
}
export async function findGalleryImage(secureUrl: string) {
  const rows = await sql`SELECT public_id, secure_url FROM gallery_images WHERE secure_url=${secureUrl} LIMIT 1`;
  return rows[0] as {public_id:string;secure_url:string}|undefined;
}
export async function deleteGalleryImage(secureUrl: string) { await sql`DELETE FROM gallery_images WHERE secure_url=${secureUrl}`; }

async function getSetting(key: string): Promise<unknown> {
  const rows = await sql`SELECT value FROM site_settings WHERE key=${key} LIMIT 1`;
  return rows[0]?.value;
}

async function saveSetting(key: string, value: unknown) {
  await sql`INSERT INTO site_settings (key,value) VALUES (${key},${JSON.stringify(value)}::jsonb) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value, updated_at=NOW()`;
}

export async function getLandingImages(legacyPictures: string[] = []): Promise<LandingImages> {
  const stored = await getSetting("landing_images");
  if (stored && typeof stored === "object" && !Array.isArray(stored)) {
    const images = { ...DEFAULT_LANDING_IMAGES };
    for (const { key } of LANDING_IMAGE_SLOTS) {
      const value = (stored as Record<string, unknown>)[key];
      if (typeof value === "string") images[key] = value;
    }
    return images;
  }
  const images = { ...DEFAULT_LANDING_IMAGES };
  if (legacyPictures.length) {
    LANDING_IMAGE_SLOTS.filter(({ key }) => key.startsWith("gallery-")).forEach(({ key }, index) => {
      images[key] = legacyPictures[index] ?? "";
    });
  }
  return images;
}

export async function saveLandingImages(images: LandingImages) {
  await saveSetting("landing_images", images);
}

export async function getPosts(): Promise<SitePost[]> {
  const stored = await getSetting("owner_posts");
  if (!Array.isArray(stored)) return [];
  return stored.filter((post): post is SitePost => {
    if (!post || typeof post !== "object") return false;
    const value = post as Partial<SitePost>;
    return typeof value.id === "string" && typeof value.title === "string" &&
      typeof value.excerpt === "string" && typeof value.body === "string" &&
      typeof value.image === "string" && typeof value.published === "boolean" &&
      typeof value.updatedAt === "string";
  });
}

export async function savePosts(posts: SitePost[]) {
  await saveSetting("owner_posts", posts);
}

export async function getSiteSettings(): Promise<SiteSettings> {
  const stored = await getSetting("site_settings");
  if (!stored || typeof stored !== "object" || Array.isArray(stored)) return DEFAULT_SITE_SETTINGS;
  const value = stored as Partial<SiteSettings>;
  return {
    messengerUrl: typeof value.messengerUrl === "string" ? value.messengerUrl : DEFAULT_SITE_SETTINGS.messengerUrl,
    facebookUrl: typeof value.facebookUrl === "string" ? value.facebookUrl : DEFAULT_SITE_SETTINGS.facebookUrl,
  };
}

export async function saveSiteSettings(settings: SiteSettings) {
  await saveSetting("site_settings", settings);
}
