# Deploying Mumbai NGO Connect (free)

Three free services, each doing one job:
- **GitHub**: holds your code (Render deploys from it)
- **Neon**: the PostgreSQL database
- **Render**: runs the Node API (web service) and the React site (static site)

Free-tier limits (checked October 2026, they change, so re-check before launch):
- Render free API sleeps after 15 minutes without visitors and takes about a minute to wake up.
- Render free services lose local files on restart. That is why photos are stored in the database.
- Neon free: 0.5 GB storage per project, compute pauses after 5 idle minutes. Photos count toward the 0.5 GB.
- Render's own free database expires after 30 days, so use Neon for the database.

## 1. Put the project on GitHub
Install Git for Windows, create a GitHub account and an empty repository named `mumbai-ngo-connect`, then in the project folder (the one containing `client` and `server`):
```
git init
git add .
git commit -m "first version"
git branch -M main
git remote add origin https://github.com/YOUR-NAME/mumbai-ngo-connect.git
git push -u origin main
```
`.env` files are ignored by `.gitignore`, so your passwords are not uploaded. Check on GitHub that no `.env` file is there.

## 2. Create the database on Neon
1. Sign up at neon.com, create a project (choose Singapore if offered, the closest region to Mumbai), and copy the **connection string** (it starts with `postgresql://` and ends with `?sslmode=require`).
2. If the string contains `&channel_binding=require`, delete that part. If you later see a channel binding error, that is why.
3. Load the tables and NGOs into it from your computer. In PowerShell, inside the `server` folder (`npm install` first if needed):
   ```
   $env:DATABASE_URL="PASTE-THE-NEON-STRING-HERE"
   npm run db:setup
   npm run seed
   ```
   Use `npm run seed` (not `seed:demo`) so no sample events appear on the live site. This setting lasts only for that terminal window.

## 3. Deploy the API on Render
New + > Web Service > connect your GitHub repo, then:
- Root Directory: `server`
- Build Command: `npm install`
- Start Command: `npm start`
- Instance type: Free
- Region: Singapore
- Environment variables:
  - `DATABASE_URL` = the Neon string
  - `JWT_SECRET` = a new long random text (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`)
  - `CLIENT_ORIGIN` = the site address from step 4 (add it after step 4)
  - optional email: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`
- Health Check Path: `/api/health`

When it is live, open `https://YOUR-API.onrender.com/api/health`. It should show `{"ok":true}`.

## 4. Deploy the website on Render
New + > Static Site > the same repo, then:
- Root Directory: `client`
- Build Command: `npm install && npm run build`
- Publish Directory: `dist`
- Environment variable `VITE_API_URL` = your API address from step 3, with no slash at the end
- Redirects/Rewrites: add a rule, Source `/*`, Destination `/index.html`, Action `Rewrite` (without it, refreshing any page except Home shows "Not Found")

## 5. Connect the two
Go back to the API service, set `CLIENT_ORIGIN` to the site address exactly as shown (no slash at the end), and save so it redeploys.

## 6. Become admin and test
1. Open the live site and register your account.
2. In PowerShell inside `server`:
   ```
   $env:DATABASE_URL="PASTE-THE-NEON-STRING-HERE"
   npm run make-admin -- your@email.com
   ```
3. Refresh the site. Check that NGOs and counts load, sign-in works, a message saves, and a photo upload shows after refreshing.

## Email on a free host
Free hosts often block the usual email ports. If emails say `failed`, try a provider that offers SMTP on port 2525 (for example Brevo), or an email service with an HTTPS API. Everything else works without email.

## Updating later
Change the code, then `git add .`, `git commit -m "what changed"`, `git push`. Render rebuilds on its own.
