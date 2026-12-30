import { neon } from "@neondatabase/serverless";
import { randomBytes, scrypt as scryptCallback } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCallback);
const { DATABASE_URL, ADMIN_SESSION_SECRET, ADMIN_USERNAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

if (!DATABASE_URL || !ADMIN_SESSION_SECRET || !ADMIN_USERNAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
  console.error("Set DATABASE_URL, ADMIN_SESSION_SECRET, ADMIN_USERNAME, ADMIN_EMAIL, and ADMIN_PASSWORD in .env.local before running this script.");
  process.exit(1);
}
if (ADMIN_SESSION_SECRET.length < 32) {
  console.error("ADMIN_SESSION_SECRET must contain at least 32 characters.");
  process.exit(1);
}
if (ADMIN_PASSWORD.length < 12) {
  console.error("ADMIN_PASSWORD must be at least 12 characters.");
  process.exit(1);
}

const sql = neon(DATABASE_URL);
const existing = await sql`SELECT id FROM admins LIMIT 1`;
if (existing.length) {
  console.error("An administrator already exists. No account was changed.");
  process.exit(1);
}

const username = ADMIN_USERNAME.trim();
const email = ADMIN_EMAIL.trim().toLowerCase();
const salt = randomBytes(16).toString("hex");
const passwordHash = (await scrypt(ADMIN_PASSWORD, salt, 64)).toString("hex");
const created = await sql`
  INSERT INTO admins (username, email, salt, password_hash)
  SELECT ${username}, ${email}, ${salt}, ${passwordHash}
  WHERE NOT EXISTS (SELECT 1 FROM admins)
  RETURNING id
`;

if (!created.length) {
  console.error("An administrator was created concurrently. No additional account was added.");
  process.exit(1);
}

console.log(`Administrator created for ${username}. Remove ADMIN_PASSWORD from .env.local and keep the credential in a password manager.`);
