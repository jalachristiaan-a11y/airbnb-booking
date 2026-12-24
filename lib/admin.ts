import { createHmac, randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { sql } from "@/lib/db";
import type { SiteContent } from "@/lib/types";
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
