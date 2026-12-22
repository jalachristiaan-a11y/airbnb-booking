# Bohol Royal Palm Airbnb and Tours

A small, static resort and tours website built with HTML, CSS, and vanilla JavaScript.

## Preview locally

From this folder, run:

```powershell
node preview-server.mjs
```

Open <http://localhost:3001>. The server serves `index.html`, `tours.html`, and files under `public/`.

## Website pages

- `index.html` contains the resort home page, package overview, accommodations, amenities, rates, gallery, and inquiry form.
- `tours.html` contains sample Bohol destinations and clearly marked optional experiences.
- `public/images/resort/` contains the property photos supplied by the owner.

## Update before publishing

Confirm the official business name, exact address, room capacity and details, amenities, tour itinerary, airport pickup conditions, current rates, and availability with the operator. Replace or wire up the placeholder phone, Facebook/Messenger, and contact links with details supplied by the owner. The inquiry form currently copies a message for the guest to paste into Messenger; it does not send or reserve anything automatically.

The advertised package is shown as 4 days / 3 nights for up to four guests, with two tour days and airport pickup. These details, all stops, and amenities remain subject to operator confirmation. The ambiguous `$1,398 (4PAX)` amount is intentionally not displayed.

## Photos and attribution

The property images in `public/images/resort/` came from the user-provided photos and represent the property. The destination photos on `tours.html` are temporary external references from Wikimedia Commons. Photo credits, license links, and source links appear on their respective cards. Keep those credits while the references remain; replace them with approved images and updated credits if the photos change.

## Deploy as a static site

The HTML pages and `public/` directory can be deployed to Netlify as a static site. Set the publish directory to the project root. Keep all files and directories together so `/public/...` asset URLs continue to resolve. For deployment on another static host, configure its publish directory to serve this project root.
