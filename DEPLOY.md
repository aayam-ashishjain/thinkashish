# Step-by-Step Deployment Guide (Neon + Render + Cloudflare Pages)

This guide takes the unzipped `thinkpress-cms-crm` repository from your machine to a live production site on a zero-cost stack.

---

## Prerequisites (Free Accounts)
- **GitHub** (to host your repository)
- **Neon** (`neon.tech`) — PostgreSQL database
- **Render** (`render.com`) — Node.js / Express backend API
- **Cloudflare** (`dash.cloudflare.com`) — React frontend + Edge SEO Pages Functions
- **Google Cloud Console** (`console.cloud.google.com`) — Admin OAuth login locked to `ashishjain76@gmail.com`
- **Cloudinary** (`cloudinary.com`) — Free image CDN & automatic WebP optimization

---

## Step 1: Set Up Neon PostgreSQL
1. Log in to [neon.tech](https://neon.tech) and click **New Project** (e.g., `thinkpress`).
2. On the dashboard, copy the **Pooled connection string** (`DATABASE_URL`). It looks like:
   `postgresql://<user>:<password>@<host>-pooler.<region>.aws.neon.tech/neondb?sslmode=require`
3. Initialize the database tables and starter config using **either** method:
   - **Option A — Neon SQL Editor (Zero local setup):**
     1. Open **SQL Editor** in Neon.
     2. Paste and run the full contents of `server/db/schema.sql`.
     3. Paste and run the full contents of `server/db/seed.sql`.
   - **Option B — Command Line:**
     ```bash
     cd server
     cp .env.example .env
     # Paste your Neon DATABASE_URL into server/.env
     npm install
     npm run db:init
     ```

---

## Step 2: Create Google OAuth Client ID
1. Go to [console.cloud.google.com](https://console.cloud.google.com) -> **APIs & Services** -> **OAuth consent screen**.
   - Select **External**, fill in App Name & your email (`ashishjain76@gmail.com`), and save.
2. Go to **Credentials** -> **Create Credentials** -> **OAuth client ID** -> **Web application**.
3. Under **Authorized JavaScript origins**, add:
   - `http://localhost:5173`
   - `https://<your-project>.pages.dev`
   - `https://<your-custom-domain>` (e.g. `https://thinkashish.in`)
4. Copy the generated **Client ID** (`xxxx.apps.googleusercontent.com`). You do **not** need the Client Secret because authentication uses Google Identity Services ID tokens verified server-side.

---

## Step 3: Get Cloudinary Credentials
1. Log in to [cloudinary.com](https://cloudinary.com) -> **Dashboard** (Programmable Media).
2. Copy three values:
   - `Cloud Name`
   - `API Key`
   - `API Secret`

---

## Step 4: Push Code to GitHub
```bash
cd thinkpress-cms-crm
git init
git add .
git commit -m "Initial ThinkPress CMS + CRM setup"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

---

## Step 5: Deploy Backend API on Render
1. Log in to [render.com](https://render.com).
2. Click **New +** -> **Web Service** -> connect your GitHub repo (or choose **Blueprint** to auto-read `render.yaml`).
3. Configure service settings:
   - **Name:** `thinkpress-api`
   - **Root Directory:** `server`
   - **Runtime:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** `Free`
4. Add Environment Variables under **Environment**:

| Key | Value |
| :--- | :--- |
| `NODE_ENV` | `production` |
| `ADMIN_EMAIL` | `ashishjain76@gmail.com` |
| `DATABASE_URL` | Your Neon pooled connection string |
| `JWT_SECRET` | Any random 64+ character string |
| `GOOGLE_CLIENT_ID` | Your Google OAuth Client ID |
| `CORS_ORIGINS` | `https://<your-project>.pages.dev,https://<your-custom-domain>,http://localhost:5173` |
| `CLOUDINARY_CLOUD_NAME` | Your Cloudinary Cloud Name |
| `CLOUDINARY_API_KEY` | Your Cloudinary API Key |
| `CLOUDINARY_API_SECRET` | Your Cloudinary API Secret |

5. Deploy and verify `https://<your-render-app>.onrender.com/api/health` returns:
   `{"ok":true,"db":"connected",...}`

---

## Step 6: Deploy Frontend + Edge SEO on Cloudflare Pages
1. Log in to [dash.cloudflare.com](https://dash.cloudflare.com) -> **Workers & Pages** -> **Create** -> **Pages** -> **Connect to Git**.
2. Select your repository and configure Build Settings:
   - **Framework preset:** `None` (or `Vite`)
   - **Root directory (advanced):** `client`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
3. Add Environment Variables (for both **Production** and **Preview**):

| Key | Value | Purpose |
| :--- | :--- | :--- |
| `VITE_API_URL` | `https://<your-render-app>.onrender.com` | Used by React in the browser |
| `VITE_GOOGLE_CLIENT_ID` | Your Google OAuth Client ID | Google Sign-In button on `/admin/login` |
| `API_BASE_URL` | `https://<your-render-app>.onrender.com` | Used by Cloudflare Pages Functions for Edge SEO, `/sitemap.xml`, `/ads.txt`, `/rss.xml` |
| `SITE_URL` | `https://<your-custom-domain>` (or `https://<your-project>.pages.dev`) | Canonical URLs & XML feeds |

4. Click **Save and Deploy**. Cloudflare automatically bundles `client/functions/*` alongside your React app.
5. *(Optional)* Attach your custom domain under **Custom domains** in Cloudflare Pages, then update `CORS_ORIGINS` on Render and **Authorized JavaScript origins** in Google Cloud Console to match.

---

## Step 7: Post-Deploy Checklist
1. Visit `https://<your-domain>/admin` and sign in with **`ashishjain76@gmail.com`**.
2. Go to **Settings & AdSense**:
   - Update your `Site URL`, bio, social links, and YouTube Channel ID (`UC...`).
   - When ready for monetization, toggle **Enable AdSense**, paste your `ca-pub-...` Publisher ID, Ad Unit Slot IDs, and your `/ads.txt` line.
3. Go to **YouTube Hub** and click **Sync YouTube RSS** to pull your latest videos automatically.
4. Go to **Resume** and fill in your full career history and optional PDF link.
5. Verify edge endpoints directly in your browser:
   - `https://<your-domain>/sitemap.xml`
   - `https://<your-domain>/robots.txt`
   - `https://<your-domain>/ads.txt`
   - `https://<your-domain>/rss.xml`
6. *(Tip for Render Free Tier)* Render spins down free instances after 15 minutes of inactivity. Set up a free monitor at [uptimerobot.com](https://uptimerobot.com) or [cron-job.org](https://cron-job.org) to ping `https://<your-render-app>.onrender.com/api/health` every 14 minutes so first-load latency stays snappy.
