# ThinkPress Update v4 — Multi-Category & Multi-Instance Featured Posts Blocks

Extract this ZIP directly inside your `thinkpress-cms-crm/` folder and choose **Replace All**.

## What Changed
1. **`server/src/routes/public.js`:** Upgraded `GET /api/public/posts` to accept one or multiple categories (`?category=A&category=B` or `?categories=A,B`) using PostgreSQL `ANY($n::text[])`, while staying 100% backwards-compatible with single-category requests.
2. **`server/src/routes/adminCategories.js`:** Renaming or deleting a category in Admin now automatically updates any `featured_posts` homepage blocks referencing that category inside the same database transaction.
3. **`client/src/pages/admin/AdminFrontPageBuilder.jsx`:**
   - Added **+ Add Featured Posts Block** button so you can add, reorder, toggle, or delete multiple `featured_posts` sections on the homepage.
   - Added a **Category Filter (1 or more)** dropdown + removable chip picker, a **Posts Count** field (`1–24`), and a **Pinned Featured Posts Only** checkbox on every `featured_posts` block.
4. **`client/src/pages/HomePage.jsx`:** Each visible `featured_posts` block now fetches its own independent filtered post list in parallel, displays active category pills, and points its "More" link directly to that category when filtering on a single category.

## Deployment
- **No SQL migration required** (stored in `site_config.homepage` JSONB).
- **No new environment variables required.**
- Push to GitHub:
  ```bash
  git add .
  git commit -m "Upgrade featured_posts block with multi-category filters and multiple instances"
  git push
  ```
