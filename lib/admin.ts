import { createHmac, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const dataDir = path.join(process.cwd(), "data");
export type Inquiry = { id: string; name: string; email: string; phone: string; message: string; createdAt: string; status: "new" | "read" | "contacted" };
export type SiteContent = { price: string; description: string; pictures: string[] };

export function configured() { return Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_SESSION_SECRET); }
export function validPassword(value: string) {
  const expected = process.env.ADMIN_PASSWORD ?? "";
  const a = Buffer.from(value); const b = Buffer.from(expected);
  return Boolean(expected) && a.length === b.length && timingSafeEqual(a, b);
}
export function sessionToken() { return createHmac("sha256", process.env.ADMIN_SESSION_SECRET ?? "").update("owner-session").digest("hex"); }
export function validSession(value?: string) {
  const expected = sessionToken(); const a = Buffer.from(value ?? ""); const b = Buffer.from(expected);
  return configured() && a.length === b.length && timingSafeEqual(a, b);
}
async function readJson<T>(name: string, fallback: T): Promise<T> {
  try { return JSON.parse(await readFile(path.join(dataDir, name), "utf8")) as T; }
  catch (error) { if ((error as NodeJS.ErrnoException).code === "ENOENT") return fallback; throw error; }
}
async function save<T>(name: string, value: T) { await mkdir(dataDir, { recursive: true }); await writeFile(path.join(dataDir, name), JSON.stringify(value, null, 2)); }
export async function getContent(): Promise<SiteContent> { return readJson("content.json", { price: "", description: "", pictures: [] }); }
export async function setContent(value: SiteContent) { await save("content.json", value); }
export async function getInquiries(): Promise<Inquiry[]> { return readJson("inquiries.json", []); }
export async function saveInquiry(value: Inquiry) { const list = await getInquiries(); list.unshift(value); await save("inquiries.json", list); }
export async function updateInquiry(id: string, status: Inquiry["status"]) { const list = await getInquiries(); const item = list.find((entry) => entry.id === id); if (!item) return false; item.status = status; await save("inquiries.json", list); return true; }
