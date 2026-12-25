# ThinkPress Combined Update (v5 + v6)

Extract this ZIP **directly inside your `thinkpress-cms-crm/` folder** and choose **Replace All**.

## Everything Included in This Single Package
1. **Fluid Responsive Design (320px Mobile -> Ultrawide):**
   - Fluid `clamp()` typography & containers, zero horizontal overflow on phones, touch-swipe Hero Carousel, and a mobile slide-over drawer for the entire Admin Dashboard.
2. **Admin-Configurable Floating Buttons (WhatsApp Channel + Optional Chat + Back-to-Top):**
   - Configure your WhatsApp Channel invite URL, label, tooltip, corner position, optional direct WhatsApp chat number, and back-to-top button in **Admin -> Settings & WhatsApp**.
3. **Full Mailing List Studio + External Provider Sync:**
   - Manage subscribers, bulk CSV import, tag segments, branded 1-click Unsubscribe (`/unsubscribe`), automated Welcome Emails, and sync with **Brevo**, **Resend**, **MailerLite**, **SMTP**, or **Webhooks**.
4. **1-Click "Publish & Email Subscribers" inside the Blog Editor (NEW in v6):**
   - Toggle **"Email subscribers when I click Save"** or hit the green **Publish & Email Subscribers** button directly inside **Admin -> Posts -> Edit** (with optional custom subject and segment tag).
   - Also supports **Send Email Alert Now** on already-published articles. Every alert logs automatically in **Admin -> Mailing List -> Campaign History**.
5. **Multi-Category & Multi-Block YouTube Hub on Homepage (NEW in v6):**
   - Add as many `youtube_hub` blocks as you want in **Admin -> Front Page & Theme** via **+ Add YouTube Hub Block**.
   - Filter each block by 1 or more categories, video count (`1–24`), and **Pinned Featured Videos Only**.
   - Clicking a category pill opens `/videos?category=...` pre-filtered.
   - Assign categories & star featured videos inline inside **Admin -> YouTube Hub** (even on RSS-synced videos).

## Deployment Steps (3 Steps)
1. **Run Neon SQL Migration:** Execute `server/db/migration_v3.sql` in **Neon SQL Editor** (safe & idempotent).
2. **Set Mail Provider Key on Render** (configure at least ONE; no new Cloudflare Pages env vars needed):
   - **Brevo (Recommended, 300/day free):** `BREVO_API_KEY`
   - **Resend (3,000/month free):** `RESEND_API_KEY`
   - **Custom SMTP:** `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_SECURE`
   - **Optional MailerLite Sync:** `MAILERLITE_API_KEY`
3. **Push to GitHub:**
   ```bash
   git add .
   git commit -m "Add fluid design, WhatsApp floating buttons, mailing list studio, publish-to-email alerts, and multi-block YouTube Hub"
   git push
   ```
