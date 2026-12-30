import { createHmac, randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { sql } from "@/lib/db";
import { EMPTY_LANDING_PAGE_CONTENT, LANDING_IMAGE_SLOTS, type LandingPageContent, type SiteContent } from "@/lib/types";
const scrypt = promisify(scryptCallback);
type AdminRow = { id: number; username: string; salt: string; password_hash: string };
export type Inquiry = { id: string; name: string; email: string; phone: string; message: string; createdAt: string; status: "new" | "read" | "contacted" };
type InquiryRow = { id: string; name: string; email: string | null; phone: string | null; message: string; created_at: string | Date; status: Inquiry["status"] };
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
  const [content, pictureRows] = await Promise.all([sql`SELECT price, description FROM site_content WHERE id=1`, sql`SELECT secure_url FROM gallery_images ORDER BY position ASC, id DESC`]);
  const row = content[0] as {price:string;description:string}|undefined;
  const pictures = pictureRows as { secure_url: string }[];
  return { price: row?.price ?? "", description: row?.description ?? "", pictures: pictures.map((picture) => picture.secure_url) };
}
export async function setContent(value: SiteContent) {
  await sql`INSERT INTO site_content (id,price,description) VALUES (1,${value.price},${value.description}) ON CONFLICT (id) DO UPDATE SET price=EXCLUDED.price, description=EXCLUDED.description, updated_at=NOW()`;
}
export async function getInquiries(): Promise<Inquiry[]> {
  const rows = await sql`SELECT id, name, email, phone, message, created_at, status FROM inquiries ORDER BY created_at DESC` as InquiryRow[];
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    email: row.email ?? "",
    phone: row.phone ?? "",
    message: row.message,
    createdAt: new Date(row.created_at).toISOString(),
    status: row.status,
  }));
}
export async function saveInquiry(value: Inquiry) {
  await sql`INSERT INTO inquiries (id, name, email, phone, message, created_at, status) VALUES (${value.id}, ${value.name}, ${value.email}, ${value.phone}, ${value.message}, ${value.createdAt}, ${value.status})`;
}
export async function updateInquiry(id: string, status: Inquiry["status"]) {
  const rows = await sql`UPDATE inquiries SET status=${status} WHERE id=${id} RETURNING id`;
  return rows.length > 0;
}
export async function addGalleryImage(publicId: string, secureUrl: string) {
  await sql`INSERT INTO gallery_images (public_id,secure_url,position) VALUES (${publicId},${secureUrl},0)`;
}
export async function findGalleryImage(secureUrl: string) {
  const rows = await sql`SELECT public_id, secure_url FROM gallery_images WHERE secure_url=${secureUrl} LIMIT 1`;
  return rows[0] as {public_id:string;secure_url:string}|undefined;
}
export async function deleteGalleryImage(secureUrl: string) { await sql`DELETE FROM gallery_images WHERE secure_url=${secureUrl}`; }

const landingPageSettingKey = "landing_page_content";

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function readStringMap(value: unknown, maxLength: number, allowedKeys?: Set<string>) {
  const result: Record<string, string> = {};
  if (!isRecord(value)) return result;
  for (const [key, entry] of Object.entries(value)) {
    if (
      key.length > 120 || !/^[a-z0-9._-]+$/.test(key) ||
      (allowedKeys && !allowedKeys.has(key)) ||
      typeof entry !== "string" || entry.length > maxLength
    ) continue;
    result[key] = entry;
  }
  return result;
}

function isSafeImageSource(value: string) {
  if (!value) return true;
  if (value.startsWith("/images/")) return !value.includes("..");
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}

function isSafeLink(value: string) {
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

export async function getLandingPageContent(): Promise<LandingPageContent> {
  const rows = await sql`SELECT value FROM site_settings WHERE key=${landingPageSettingKey} LIMIT 1`;
  const stored = rows[0]?.value;
  if (!isRecord(stored)) return { ...EMPTY_LANDING_PAGE_CONTENT, text: {}, links: {}, images: {}, imageAlts: {} };

  const imageKeys = new Set<string>(LANDING_IMAGE_SLOTS.map(({ key }) => key));
  const images = readStringMap(stored.images, 2048, imageKeys);
  const imageAlts = readStringMap(stored.imageAlts, 500, imageKeys);
  for (const [key, source] of Object.entries(images)) {
    if (!isSafeImageSource(source)) delete images[key];
  }
  const links = readStringMap(stored.links, 2048);
  for (const [key, href] of Object.entries(links)) {
    if (!isSafeLink(href)) delete links[key];
  }

  return {
    text: readStringMap(stored.text, 4000),
    links,
    images,
    imageAlts,
  };
}

export async function isLandingImageInUse(secureUrl: string) {
  const content = await getLandingPageContent();
  return Object.values(content.images).includes(secureUrl);
}

export async function saveLandingPageContent(value: LandingPageContent) {
  const text = { ...value.text };
  const hasDescription = Object.prototype.hasOwnProperty.call(text, "package.description");
  const hasPrice = Object.prototype.hasOwnProperty.call(text, "package.price");
  const description = text["package.description"];
  const price = text["package.price"];
  delete text["package.description"];
  delete text["package.price"];

  if (hasDescription || hasPrice) {
    const current = await getContent();
    await setContent({
      price: hasPrice ? price : current.price,
      description: hasDescription ? description : current.description,
      pictures: current.pictures,
    });
  }

  await sql`INSERT INTO site_settings (key,value) VALUES (${landingPageSettingKey},${JSON.stringify({ text, links: value.links, images: value.images, imageAlts: value.imageAlts })}::jsonb) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value, updated_at=NOW()`;
}
