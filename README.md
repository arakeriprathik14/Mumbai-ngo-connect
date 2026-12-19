# Mumbai NGO Connect

A website that connects people with Mumbai NGOs: browse NGOs by cause (with photos, website links and maps), message them (the NGO gets an email), follow them to get emailed about events, and offer items (clothes, stationery, books and similar, never money). The backend stores members, NGOs, messages, donations and every connection between a member and an NGO, and reports how many people visited and connected.

## Tech (only what the project needs)
JavaScript, Node.js (Express), React.js, HTML5, CSS3, PostgreSQL, Google Maps.
No Firebase, Python, MongoDB or Mapbox. Sign-in is built in (bcrypt password hashes and signed login tokens), and event alerts are sent by email.

## Folder layout
```
mumbai-ngo-connect/
  database/schema.sql        tables + the 7 causes
  database/demo_events.sql   sample events for the Events page
  data/ngos.json             the 24 NGOs
  server/                    Express API
    src/routes/              auth, ngos, events, donations, messages, stats
    scripts/                 setup-db.js, seed.js, make-admin.js
  client/                    React app (src/pages, src/components)
```

## Run it in VS Code
You need Node.js (LTS) and PostgreSQL installed. Open the `mumbai-ngo-connect` folder in VS Code, then use its terminal (Terminal > New Terminal).

1. **Create an empty database** named `ngo_connect` (pgAdmin, or `psql -U postgres -c "CREATE DATABASE ngo_connect;"`).
2. **Server setup**
   ```bash
   cd server
   npm install
   ```
   Copy `.env.example` to `.env`, then set `DATABASE_URL` (your Postgres password) and `JWT_SECRET` (generate one with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`).
3. **Create the tables and load the NGOs**
   ```bash
   npm run db:setup
   npm run seed:demo        # NGOs plus sample events (use "npm run seed" for NGOs only)
   ```
4. **Start the server:** `npm run dev` (runs at http://localhost:4000)
5. **Start the website** in a second terminal (click + in the terminal panel):
   ```bash
   cd client
   npm install
   npm run dev
   ```
   Copy `client/.env.example` to `client/.env` (it can stay empty). Open http://localhost:5173.
6. **Make yourself admin:** register on the site, then in the server folder run `npm run make-admin -- you@example.com`. The **Admin** page then shows visitor and connection numbers, lets you hide fake NGOs, and hands a listed NGO to a registered NGO account.

### Email (optional but needed for real emails)
Fill the `SMTP_*` values in `server/.env` (Gmail with an app password, Brevo or SendGrid SMTP all work). Without them everything still works and is saved, but emails are skipped.

## How the pieces work
- **Bridge:** every follow, message and donation offer adds a row to `connections` (member + NGO + type). Members see theirs in **My dashboard**. NGOs see messages and offers in theirs.
- **Email:** sending a message or a donation offer saves it, then emails the NGO (its own address, or its owner's). `Reply-To` is the member, so the NGO answers directly. `messages.email_status` records `sent`, `skipped`, `failed` or `no_address`.
- **Event alerts:** when an NGO posts an event, everyone following it gets an email.
- **Donations by work:** each cause lists the item types it takes (`categories.accepts`). The Donate page starts from a cause, shows only its NGOs, and the API rejects items that cause does not use.
- **Visitor counts:** the website sends an anonymous random id on every page view to `/api/track`. `/api/stats` (public) and `/api/admin/stats` report unique visitors, members, connections and members who connected, per NGO as well.
- **Photos:** NGOs upload JPG, PNG or WebP (5 MB) from their dashboard. Files are saved in `server/uploads`. For a live site, use cloud storage, since many hosts wipe local disks.
- **New NGOs** are listed on the site the moment they register, with the cause, area, address, phone and website they entered. They can then add photos and edit details. Admins can hide a fake one from the Admin page. To review each NGO before it appears, set `AUTO_APPROVE_NGOS=false` in `server/.env`.
- **Sign-in:** passwords are stored as bcrypt hashes. A login lasts 7 days. Five wrong passwords lock that email for 15 minutes. There is no "forgot password" yet.

## Things to check before launch
- **Photos:** none are included, because real photos of these NGOs could not be downloaded and copying images from their sites needs their permission. Cards show a coloured initials block until an NGO uploads a photo.
- **Websites, addresses, phones:** only `cry.org` (CRY, with its Mumbai address and phone) and the Bombay SPCA Parel address and phone were checked against sources while building. The other website links in `data/ngos.json` (Smile Foundation, YUVA India, ConnectFor, Swades Foundation, Dignity Foundation, Akshara Centre, United Way of Mumbai) came from memory and are unchecked. Open each one and fix `data/ngos.json` before seeding. NGOs with no website show "No website listed".
- **Contact emails:** none of the seeded NGOs has an email on file, so messages to them are saved but not emailed until an owner or admin adds one (NGO dashboard).
- **Added NGOs:** Bombay SPCA, Welfare of Stray Dogs, Shanti Avedna Sadan and Dignity Foundation were added by me, not from your list. Verify them.
- **Sample events** are labelled "Sample event" and are not real NGO events. Remove them with `DELETE FROM events WHERE is_demo;`.
- This code passed syntax and import checks but has not been run end to end, since that needs a database.

## API summary
Public: `GET /api/categories`, `/ngos?category=&q=`, `/ngos/:id`, `/events`, `/needs`, `/stats`, `POST /api/track`, `/auth/register`, `/auth/login`
Signed in: `GET /api/me`, `POST /api/messages`, `/donations`, `POST|DELETE /api/ngos/:id/follow`, `GET /api/me/connections`, `/messages/mine`, `/donations/mine`
NGO: `POST /api/events`, `/needs`, `/ngos/:id/photos`, `PATCH /api/ngos/:id`, `GET /api/messages/inbox`, `/donations/incoming`, `/ngo/stats`, `PATCH /api/donations/:id`
Admin: `GET /api/admin/stats`, `/ngos/pending`, `PATCH /api/ngos/:id/approve`, `POST /api/ngos/:id/owner`
