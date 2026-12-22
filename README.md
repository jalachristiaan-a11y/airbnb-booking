# Bohol Royal Palm Airbnb and Tours

## Owner dashboard (server required)

Set up the single owner login by setting unique values for `ADMIN_PASSWORD` and `ADMIN_SESSION_SECRET` in `.env` or `.env.local`; keep both values private. Start the app with `npm.cmd run dev` and open <http://localhost:3000>. Use the **Owner login** link in the landing page footer to open the dashboard. The landing page, dashboard, and API now run on the same Next.js server and origin; no separate preview server is needed. The dashboard has separate Gallery (`/admin/gallery`) and Inquiries (`/admin/inquiries`) pages, and stores content and inquiries in `data/` and uploaded pictures in `public/uploads/`.

The landing page inquiry form submits customer details to `POST /api/inquiries`; the dashboard shows the inquiry and its contact information. The saved package price, description, and uploaded pictures are loaded onto the landing page. A static Netlify deployment alone cannot run this backend: production hosting needs a Node.js server and persistent storage for inquiry data and uploads.

A resort and tours website built with HTML, CSS, and vanilla JavaScript, with a Next.js owner dashboard and inquiry backend.

## Run locally

From this folder, configure the admin credentials as described above, then run:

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

The HTML pages and `public/` directory can be hosted statically, but static-only hosting will not run the admin dashboard, save inquiries, or persist uploaded pictures. To keep those features connected, deploy the app to a Node.js host with persistent storage for `data/` and `public/uploads/`.
