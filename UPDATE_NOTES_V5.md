# ThinkPress Update v5 — Fluid Responsive Design, Floating WhatsApp Channel & Full Mailing List App

Extract this ZIP directly inside your `thinkpress-cms-crm/` folder and choose **Replace All**.

## What Was Added
1. **Fluid Responsive Design (320px Mobile -> Tablet -> Desktop -> Ultrawide):**
   - Added `.fluid-shell`, `clamp()` fluid typography, overflow-safe prose/code/tables/iframes, and notched mobile safe-area inset padding (`client/src/index.css`).
   - Upgraded `AdminLayout.jsx` with a full mobile/tablet top bar + slide-over navigation drawer so the entire Admin panel works seamlessly on phones and tablets.
   - Upgraded `Navbar`, `Footer`, `HomePage`, `HeroCarousel`, `BlogPage`, `PostDetailPage`, `VideosPage`, `ResumePage`, and `ContactPage` for zero horizontal overflow on any viewport.
2. **Admin-Configurable Floating Buttons (WhatsApp Channel + Quick Subscribe + Scroll-to-Top):**
   - Configure inside **Admin -> Mailing & WhatsApp -> WhatsApp & Floating**.
   - Supports your **WhatsApp Channel Invite URL**, custom button label, bottom-right/bottom-left placement, optional **Direct WhatsApp Chat** button, floating **Subscribe Modal** button, and **Scroll-to-Top** button.
3. **Fully Functional Mailing List Application (`/admin/mailing`):**
   - **Campaign Composer:** Draft, test-send, and broadcast HTML newsletters to all active subscribers, with a **1-click "Load from published article"** importer and automatic 1-click Unsubscribe links (`/unsubscribe?token=...`).
   - **Multi-Provider Support:** Works with **Brevo** (free 300 emails/day + contact list sync), **Resend** (free 3,000 emails/month + audience sync), **Custom SMTP** (Gmail App Password, Zoho, Hostinger, Amazon SES via `nodemailer`), **Mailchimp** sync, or **Kit / ConvertKit** sync.
   - **Welcome Emails & Bulk Import:** Automatic welcome emails on signup + bulk CSV/line subscriber import & export.

## Deployment Steps
1. Unzip directly inside `thinkpress-cms-crm/` and overwrite files.
2. Run `server/db/migration_v3_mailing.sql` inside your **Neon SQL Editor** (safe & idempotent).
3. *(Optional, for sending emails)* Add your chosen provider secret in **Render Environment Variables** (e.g., `BREVO_API_KEY`, `RESEND_API_KEY`, or `SMTP_HOST`/`SMTP_USER`/`SMTP_PASS`), or configure directly in **Admin -> Mailing & WhatsApp -> Email Provider**.
4. Push to GitHub (`git add . && git commit -m "Add fluid responsive layout, floating WhatsApp channel, and mailing list app" && git push`). Render installs `nodemailer` automatically and Cloudflare Pages rebuilds the frontend.
