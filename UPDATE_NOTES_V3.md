# ThinkPress Cumulative Update (v2 + v3)

Extract this ZIP **directly inside your `thinkpress-cms-crm` folder** and choose **Replace All**. (Do NOT create an extra `thinkpress-cms-crm/thinkpress-cms-crm/` subfolder — `client/`, `server/`, and `render.yaml` are already at the root of this ZIP!)

## What's Included
1. **Logo Upload & Punch Line (in TWO places):**
   - Right at the top of **Admin -> Front Page & Theme** AND inside **Admin -> Settings & AdSense**.
   - Direct Cloudinary upload, Media Library picker, or manual URL paste + live Header preview.
   - Renders cleanly in both `Navbar` and `Footer`.
2. **Multiple Hero HTML / Structured Slides + Auto-Play Carousel:**
   - Add multiple Hero slides (`+ Add Hero HTML Slide` or `+ Add Structured Hero Slide`) in **Admin -> Front Page & Theme**.
   - Toggle any Hero slide between **Structured** and **Raw HTML** modes.
   - When 2+ Hero slides are visible, `HomePage` renders them as an auto-playing carousel with customizable **Time Lapse (seconds)**, **Auto-play**, **Pause on Hover**, **Arrows**, and **Dots**.
3. **Upload & Auto-Import Resume (PDF, DOCX, TXT, MD, JSON):**
   - In **Admin -> Resume**, upload your resume file to automatically extract Full Name, Headline, Summary, Core Competencies, Experience Timeline, Publications, and Education via Gemini AI and publish straight to `/resume`.
   - Optionally uploads the original PDF to Cloudinary for the public Download PDF button.
4. **All v2 Features Included Too:**
   - AI SEO Title, Meta Description & Tags generator in Post Editor.
   - Managed Categories CRUD (`/admin/categories`) + dropdowns everywhere.

## Deployment Steps
1. Extract this ZIP directly into your `thinkpress-cms-crm/` folder (overwrite existing files).
2. In **Neon SQL Editor**, run `server/db/migration_v2.sql` (if not already run).
3. In **Render Environment Variables**, ensure these are set:
   - `GEMINI_API_KEY` = your Google AI Studio key (`https://aistudio.google.com/apikey`)
   - `GEMINI_MODEL` = `gemini-3.5-flash-lite` *(optional default)*
4. Push to GitHub (`git add . && git commit -m "Add hero carousel, logo uploader, resume importer" && git push`). Render will automatically run `npm install` (picking up `mammoth` for DOCX resumes) and Cloudflare Pages will rebuild the frontend.
