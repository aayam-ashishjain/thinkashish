-- Run this idempotent migration in Neon SQL Editor if you already initialized v1
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Seed starter categories
INSERT INTO categories (name, slug, description)
VALUES
  ('AI & Architecture', 'ai-architecture', 'Production LLM systems, enterprise architecture, and AI governance.'),
  ('Agile & Delivery', 'agile-delivery', 'Technical program management, Scrum practices, and delivery leadership.'),
  ('Data Engineering', 'data-engineering', 'Databricks, Medallion Architecture, PySpark, and cloud FinOps.'),
  ('Investing & Finance', 'investing-finance', 'Stock market explainers, portfolio strategy, and financial literacy.'),
  ('Leadership', 'leadership', 'Executive decision-making, team building, and career notes.'),
  ('General', 'general', 'General essays and announcements.')
ON CONFLICT (name) DO NOTHING;

-- Backfill any existing distinct categories already present in posts or videos
INSERT INTO categories (name, slug)
SELECT DISTINCT
  TRIM(cat) AS name,
  TRIM(BOTH '-' FROM REGEXP_REPLACE(LOWER(TRIM(cat)), '[^a-z0-9]+', '-', 'g')) AS slug
FROM (
  SELECT category AS cat FROM posts WHERE category IS NOT NULL AND TRIM(category) <> ''
  UNION
  SELECT category AS cat FROM videos WHERE category IS NOT NULL AND TRIM(category) <> ''
) existing
ON CONFLICT DO NOTHING;

-- Ensure logoUrl and punchline keys exist on site_config -> general
UPDATE site_config
SET value = jsonb_set(
  jsonb_set(
    value,
    '{logoUrl}',
    COALESCE(value->'logoUrl', '""'::jsonb),
    true
  ),
  '{punchline}',
  COALESCE(value->'punchline', COALESCE(value->'tagline', '""'::jsonb)),
  true
),
updated_at = NOW()
WHERE key = 'general';
