# ThinkPress — Personal CMS, Blog, Portfolio & Lightweight CRM

Full-stack WordPress-style CMS + CRM built with **React (Vite + Tailwind)** on **Cloudflare Pages**, **Node.js + Express** on **Render**, and **PostgreSQL** on **Neon**.

## Features Included
- **Admin Dashboard (Google OAuth only):** Strictly locked to `ashishjain76@gmail.com`.
- **Front Page Customizer:** Reorder and toggle homepage sections (Hero, Featured Articles, YouTube Hub, Resume Highlights, Newsletter/Lead CTA, Custom HTML, Ad Slots), customize accent color, font pair, and default Light/Dark mode.
- **WordPress-Style Menu Builder:** Multi-level header navigation with nested dropdown items + footer links.
- **Blog Center & Custom Pages:** TipTap WYSIWYG block editor (headings, code blocks, links, Cloudinary image picker, YouTube embeds), categories, tags, drafts/published status, reading time, view counters, likes, and moderated comments with honeypot spam filtering.
- **Edge SEO via Cloudflare Pages Functions:** Dynamic `<title>`, meta description, canonical URL, Open Graph, Twitter Cards, JSON-LD `Article`/`Person` schema injected at the edge (cached for 5 minutes to hide Render cold starts), plus dynamic `/sitemap.xml`, `/robots.txt`, `/ads.txt`, and `/rss.xml`.
- **Google AdSense Manager:** Enter your `ca-pub-...` ID and `ads.txt` line in Admin, then toggle Header, Mid-Article, Sidebar, and Footer slots globally or per post.
- **1-Click Social Sharing (Zero API Keys Required):** Instant share popups for LinkedIn, X, Facebook, WhatsApp, and Reddit; **Copy Clean HTML for LinkedIn Articles**; and a client-side **9:16 Story Card PNG generator** (with Web Share API support on mobile) for Facebook & Instagram Stories.
- **Interactive Resume & YouTube Hub:** Admin-editable career timeline, skills, publications, and 1-click PDF print/download; YouTube hub with manual embeds and zero-API **YouTube Channel RSS auto-sync**.
- **Built-In CRM:** Lead capture form, pipeline statuses (`new`, `contacted`, `qualified`, `won`, `archived`), internal notes, and newsletter subscriber list with CSV export.
- **Cloudinary Media Library:** Signed direct uploads from the admin panel with automatic WebP/quality optimization.

---

## Step 1: Set Up Neon PostgreSQL
1. Create a free project at [neon.tech](https://neon.tech).
2. Copy the pooled connection string (`DATABASE_URL`).
3. Initialize the database locally (or from Render Shell):
   ```bash
   cd server
   cp .env.example .env
   # Put your Neon DATABASE_URL into server/.env
   npm install
   npm run db:init
   ```
   `db:init` runs `db/schema.sql` and `db/seed.sql` idempotently.

## Step 2: Configure Google OAuth & Cloudinary
1. **Google Cloud Console:**
   - Create an OAuth 2.0 Web Client ID.
   - Add **Authorized JavaScript origins**:
     - `http://localhost:5173`
     - `https://your-site.pages.dev`
     - `https://your-custom-domain.com`
   - Copy the **Client ID** (`GOOGLE_CLIENT_ID` on server, `VITE_GOOGLE_CLIENT_ID` on client).
2. **Cloudinary (Free Tier):**
   - Grab `Cloud Name`, `API Key`, and `API Secret` from your Cloudinary dashboard and place them in Render environment variables.

## Step 3: Deploy Backend to Render
1. Push this repository to GitHub.
2. On [render.com](https://render.com), create a **Web Service** (or use **Blueprint** with `render.yaml`):
   - **Root Directory:** `server`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
3. Add Environment Variables:
   - `DATABASE_URL` = Neon Postgres URL
   - `ADMIN_EMAIL` = `ashishjain76@gmail.com`
   - `JWT_SECRET` = long random string (64+ chars)
   - `GOOGLE_CLIENT_ID` = your Google OAuth Client ID
   - `CORS_ORIGINS` = `https://your-site.pages.dev,https://your-custom-domain.com,http://localhost:5173`
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
4. Verify `https://<your-render-app>.onrender.com/api/health` returns `{"ok":true}`.

## Step 4: Deploy Frontend + Edge SEO to Cloudflare Pages
1. On [dash.cloudflare.com](https://dash.cloudflare.com) -> **Workers & Pages** -> **Create** -> **Pages** -> **Connect to Git**.
2. Configure Build Settings:
   - **Root Directory:** `client`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
3. Add Environment Variables in Cloudflare Pages (for both Production & Preview):
   - `VITE_API_URL` = `https://<your-render-app>.onrender.com`
   - `VITE_GOOGLE_CLIENT_ID` = your Google OAuth Client ID
   - `API_BASE_URL` = `https://<your-render-app>.onrender.com` *(used by Cloudflare Pages Functions for edge SEO, sitemap, rss, and ads.txt)*
   - `SITE_URL` = `https://your-custom-domain.com`
4. Cloudflare automatically compiles `client/functions/*` alongside `dist/`.

## Local Development
```bash
# Terminal 1: API
cd server
npm install
npm run dev

# Terminal 2: React Frontend
cd client
cp .env.example .env
npm install
npm run dev
```
Visit `http://localhost:5173` for the site and `http://localhost:5173/admin` to sign in with `ashishjain76@gmail.com`.
"# thinkpress" 
