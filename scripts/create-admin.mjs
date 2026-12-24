import { neon } from "@neondatabase/serverless";
import { randomBytes, scrypt as scryptCallback } from "node:crypto";
import { promisify } from "node:util";
const scrypt=promisify(scryptCallback);
const {DATABASE_URL,ADMIN_USERNAME,ADMIN_EMAIL,ADMIN_PASSWORD}=process.env;
if(!DATABASE_URL||!ADMIN_USERNAME||!ADMIN_EMAIL||!ADMIN_PASSWORD){console.error("Set DATABASE_URL, ADMIN_USERNAME, ADMIN_EMAIL and ADMIN_PASSWORD in .env.local before running this script.");process.exit(1);}
if(ADMIN_PASSWORD.length<12){console.error("ADMIN_PASSWORD must be at least 12 characters.");process.exit(1);}
const sql=neon(DATABASE_URL); const existing=await sql`SELECT id FROM admins LIMIT 1`; if(existing.length){console.error("An administrator already exists. No account was changed.");process.exit(1);}
const salt=randomBytes(16).toString("hex"); const hash=(await scrypt(ADMIN_PASSWORD,salt,64)).toString("hex");
const created=await sql`INSERT INTO admins(username,email,salt,password_hash) SELECT ${ADMIN_USERNAME},${ADMIN_EMAIL.toLowerCase()},${salt},${hash} WHERE NOT EXISTS (SELECT 1 FROM admins) RETURNING id`;
if(!created.length){console.error("An administrator was created concurrently. No additional account was added.");process.exit(1);}
console.log(`Administrator created for ${ADMIN_USERNAME}. Remove ADMIN_PASSWORD from .env.local now and keep the credential in a password manager.`);
