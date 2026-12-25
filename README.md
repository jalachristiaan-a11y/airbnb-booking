# Bohol Royal Palm — Next.js owner-managed website

## Backend services
- Neon PostgreSQL stores administrator credentials (salted scrypt hash), resort content and gallery metadata.
- Cloudinary stores the actual uploaded images.
- Render hosts the Next.js application. The application does not depend on a Render disk for image or content persistence.

## 1. Install dependencies

Node.js 22 or later is required. Run from the folder containing `package.json`:

```bash
npm install @neondatabase/serverless
npm ci
```

The first command updates `package.json` and `package-lock.json` with the Neon driver. Commit both files after local verification.

## 2. Configure `.env.local`

```env
DATABASE_URL=your_pooled_neon_connection_string
ADMIN_SESSION_SECRET=generate_a_random_secret_at_least_32_characters
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

Never commit `.env.local`. Keep the Neon pooled connection string and Cloudinary API secret private.

## 3. Create database tables

Open your Neon project → SQL Editor. Paste and run the complete contents of `db/schema.sql` once. This creates `admins`, `site_content`, `gallery_images`, `site_settings`, `packages`, and `activity_logs`.

## 4. Create the owner's account (administrator only)

Temporarily add these values to `.env.local`:

```env
ADMIN_USERNAME=owner_username
ADMIN_EMAIL=owner@example.com
ADMIN_PASSWORD=a-unique-password-at-least-12-characters
```

Run:

```bash
npm run db:setup
```

The script creates an account only if no admin exists. It stores a salted scrypt hash, not the plaintext password. After success, remove `ADMIN_PASSWORD` from `.env.local`; keep the session secret. Give the owner the username and password privately. Public registration is disabled.

## 5. Manage the live website

Sign in at `/owner-portal`. The sidebar includes:
- **Landing page** — replace or clear the photos assigned to specific sections; unassigned gallery uploads do not change the page.
- **Posts** — save drafts or publish updates on the landing page.
- **Gallery** — manage reusable uploaded images. Images currently used by the landing page or a post must be replaced or cleared before deletion.
- **Settings** — update the Messenger and Facebook links shown on the landing page.

The existing `site_settings` table stores these editable settings and posts, so no additional database migration is needed when the schema above has already been applied.

## 6. Run locally

```bash
npm run dev
```

Owner portal is available through the homepage footer.

## 7. Deploy

Connect the feature branch to Render. Add `DATABASE_URL`, `ADMIN_SESSION_SECRET`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` as Render environment variables. Do not set `ADMIN_PASSWORD` in production after provisioning.

## Notes
- Content edits are saved to Neon and do not require redeployment.
- Uploaded images are sent server-side to Cloudinary and their URLs/public IDs are stored in Neon.
- Existing locally stored JSON content and uploaded images are not automatically migrated. Export/migrate them before switching production traffic if they contain owner data.
- The free plans have quotas and may sleep or throttle.
