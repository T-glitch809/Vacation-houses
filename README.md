# Naš drugi dom

"Our second home": the family booking site for the houses in Bohinj and Aurisina. Built with Next.js, Supabase (database + login), and Vercel (hosting). Everything runs on free plans.

## What it does

- **Login:** only emails on the whitelist can sign in. People get a magic link plus a 6-digit code by email.
- **House picker, then calendar:** everyone sees every booking on the houses they have access to.
- **Bookings:** overlaps are allowed. Each stay is either "Visitors welcome" or "Alone time" (shown, not enforced). You can join someone's stay or book both houses.
- **Approvals:** the house's host approves or declines, with a reason. Requests auto-decline after 5 days. Changes to and cancellations of approved stays need the host's OK again. A host's own bookings are approved straight away.
- **House info:** address and rules are always visible. The key location and Wi-Fi only show up for people with an approved stay.
- **Weather:** per-house Open-Meteo forecast for the next ~2 weeks, typical weather (10-year average) further out.
- **Live webcam** button per house (editable in Settings).
- **Add to calendar:** approved stays get a Google Calendar link and an .ics download (Apple/Outlook); the approval email carries the .ics too.
- **Emails:** the host gets every request, change, and cancellation. Guests get updates on their own stay plus a reminder 2 days before arrival.
- **Stats:** nights per person, visible to hosts and admins.
- **Admin page:** whitelist, per-person house access, hosts, and adding houses.
- Slovenian by default, with an English switch. The theme follows the season (winter, spring, summer, autumn).

## Setup (one time, about 20 minutes)

### 1. Supabase (database + login)
1. Sign up at https://supabase.com and create a new project (region: Frankfurt or nearest). Save the database password somewhere.
2. Open **SQL Editor → New query** and paste in all of `supabase/schema.sql`. **Change `YOUR_EMAIL@example.com` at the bottom to your own email**, then click Run.
3. Go to **Project Settings → API** and copy the `Project URL`, the `anon` key, and the `service_role` key. You'll need them in step 3.

### 2. Gmail for sending emails
Supabase's built-in email only reaches its own team members, so we use a Gmail account instead.
1. Use a Gmail account (making a new one for the family is fine). Turn on 2-step verification.
2. Open https://myaccount.google.com/apppasswords, create an app password called "Nas drugi dom", and copy the 16 letters.
3. In Supabase, go to **Authentication → Emails → SMTP Settings** and enable custom SMTP: host `smtp.gmail.com`, port `465`, user = the Gmail address, password = the app password, sender = the same Gmail address.
4. In **Authentication → Emails → Templates → Magic Link**, make sure the code is included. For example:
   ```html
   <h2>Prijava / Sign in</h2>
   <p><a href="{{ .ConfirmationURL }}">Prijava · Naš drugi dom</a></p>
   <p>Koda / Code: <strong>{{ .Token }}</strong></p>
   ```
5. In **Authentication → URL Configuration**, set the Site URL to your Vercel address (from step 3) and add `https://YOUR-SITE.vercel.app/auth/callback` under Redirect URLs.

### 3. Vercel (hosting)
1. Sign up at https://vercel.com with your GitHub account.
2. Click **Add New → Project** and import `Vacation-houses`. Name the project **nasdrugidom** so the address becomes `nasdrugidom.vercel.app`.
3. Under **Environment Variables**, add everything from `.env.example`:
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (from Supabase)
   - `NEXT_PUBLIC_SITE_URL`: your site address, for example `https://nasdrugidom.vercel.app`
   - `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465`, `SMTP_USER`, `SMTP_PASS` (the app password), `MAIL_FROM`
   - `CRON_SECRET`: any long random string
4. Click Deploy. The daily job (auto-decline and reminders) runs on its own at 07:00 Slovenian time in winter (06:00 UTC).

### 4. First login
Open the site, enter your email, and sign in. Then go to **Nastavitve / Settings** to:
- add family members (email + name) and tick which houses each person can see,
- set the host of Bohinj and Trst,
- rename the houses or add more.

## Photos
Real photos of Lake Bohinj (one per season) and of the Duino-Aurisina coast near Trst are stored in `assets/photos/`, all free-licensed from Wikimedia Commons. The credits the licenses require are on the site's `/credits` page and in `lib/photos.ts`. To swap a photo, replace the file and update its credit. You can also give a house its own photo link on the Settings page.

Local design preview without a database: `MOCK=1 npm run build && MOCK=1 npm start`.

## Local development
```bash
cp .env.example .env.local   # fill in the values
npm install
npm run dev
```
