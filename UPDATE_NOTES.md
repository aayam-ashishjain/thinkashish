# ThinkPress Patch v2 — AI SEO Generator, Category Management & Brand Logo/Punchline

## How to Apply This Patch
1. Extract this ZIP directly into the parent folder containing your existing `thinkpress-cms-crm/` repository and allow it to add/overwrite the 21 changed files.
2. Run `server/db/migration_v2.sql` inside your **Neon SQL Editor** (safe & idempotent; creates the `categories` table, backfills existing post/video categories, and adds `logoUrl` + `punchline` keys to `site_config`).
3. Add the new environment variables on **Render** (no new Cloudflare Pages env vars needed):
   - `GEMINI_API_KEY` = your Google AI Studio API key (from https://aistudio.google.com/apikey)
   - `GEMINI_MODEL` = `gemini-3.5-flash-lite` *(optional; defaults to `gemini-3.5-flash-lite`, or set `gemini-4-hydrogen`)*
4. Commit and push to GitHub. Render and Cloudflare Pages will automatically redeploy.

## What Was Added / Changed
- **AI SEO & Tags Generator (`server/src/routes/adminAi.js`, `AdminPostEditorPage.jsx`):**
  - 1-click **AI SEO & Tags** / **Auto-fill with AI** button inside the Post Editor.
  - Reads your blog headline, excerpt, and rich content, then generates a <60-char SEO Title, 130-158 char Meta Description, and comma-separated Tags using structured JSON output from the Gemini API (zero extra npm packages required).
- **Category Manager + Dropdowns Everywhere (`server/src/routes/adminCategories.js`, `AdminCategoriesPage.jsx`, `AdminPostEditorPage.jsx`, `AdminPostsPage.jsx`, `BlogPage.jsx`, `AdminVideosPage.jsx`, `VideosPage.jsx`):**
  - New **Categories** page in Admin (`/admin/categories`) with Add, Rename (cascades to posts & videos), and Delete (safely reassigns to `General`).
  - Category is now a `<select>` dropdown everywhere it is selected or filtered.
- **Logo Upload & Punch Line (`AdminSettingsPage.jsx`, `Navbar.jsx`, `Footer.jsx`, `public.js`):**
  - Upload a custom logo directly to Cloudinary or pick from the Media Library inside **Admin -> Settings & AdSense**, with a live Header Preview.
  - Set a **Punch Line** rendered directly below the logo in both the site Navbar and Footer.
