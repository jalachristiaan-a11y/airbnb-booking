# Bohol Royal Palm Airbnb and Tours

## Owner dashboard (server required)

The landing page, owner dashboard, and API run on the same Next.js server. The database uses Neon; gallery uploads use Cloudinary. Copy `.env.example` to `.env.local` and set `DATABASE_URL`, a private `ADMIN_SESSION_SECRET` of at least 32 characters, and the Cloudinary credentials. Run the SQL in `db/schema.sql` against the Neon database before starting the app.

To provision the first owner login, set `ADMIN_USERNAME`, `ADMIN_EMAIL`, and a unique `ADMIN_PASSWORD` of at least 12 characters in `.env.local`, then run `npm.cmd run db:setup`. The command creates one owner account and refuses to add another. Remove `ADMIN_PASSWORD` from `.env.local` after setup; keep the session secret stable and private.

Install dependencies with `npm.cmd ci`, then run `npm.cmd run dev` and open <http://localhost:3000>. The landing page inquiry form saves messages to Neon; the owner dashboard includes the website editor, gallery, and inquiries. Production hosting must provide the database and Cloudinary environment variables.

A resort and tours website built with HTML, CSS, and vanilla JavaScript, with a Next.js owner dashboard and inquiry backend.

## Run locally

From this folder, configure `.env.local` as described above, run the schema and owner setup once, then start the app:

```powershell
npm.cmd run dev
```

Open <http://localhost:3000>. The landing page, tours page, admin dashboard, and API all share this address.

## Website pages

- `index.html` contains the resort home page, package overview, accommodations, amenities, rates, gallery, and inquiry form.
- `tours.html` contains sample Bohol destinations and clearly marked optional experiences.
- `public/images/resort/` contains the property photos supplied by the owner.

## Update before publishing

Confirm the exact address, room capacity and details, amenities, tour itinerary, airport pickup conditions, current rates, and availability with the operator. The phone and Facebook links are set to the contact details supplied by the owner. The inquiry form saves inquiries for the owner to review; it does not reserve anything automatically.

The advertised package is shown as 4 days / 3 nights for up to four guests, with two tour days and airport pickup. These details, all stops, and amenities remain subject to operator confirmation. The ambiguous `$1,398 (4PAX)` amount is intentionally not displayed.

## Photos and attribution

The property images in `public/images/resort/` came from the user-provided photos and represent the property. The destination photos on `tours.html` are temporary external references from Wikimedia Commons. Photo credits, license links, and source links appear on their respective cards. Keep those credits while the references remain; replace them with approved images and updated credits if the photos change.

## Static-only hosting

Static-only hosting will not run the admin dashboard, save inquiries, or upload images. Deploy the app to a Node.js host and configure the Neon and Cloudinary environment variables to use those features.
