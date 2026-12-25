-- Run this idempotent migration in Neon SQL Editor for v5 (Mailing List + WhatsApp Channel defaults)
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Upgrade newsletter_subscribers with tags, source, unsubscribe token & timestamp
ALTER TABLE newsletter_subscribers
  ADD COLUMN IF NOT EXISTS tags TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'website',
  ADD COLUMN IF NOT EXISTS unsubscribe_token TEXT,
  ADD COLUMN IF NOT EXISTS unsubscribed_at TIMESTAMPTZ;

UPDATE newsletter_subscribers
SET unsubscribe_token = encode(gen_random_bytes(24), 'hex')
WHERE unsubscribe_token IS NULL OR unsubscribe_token = '';

CREATE UNIQUE INDEX IF NOT EXISTS idx_newsletter_unsub_token
  ON newsletter_subscribers (unsubscribe_token)
  WHERE unsubscribe_token IS NOT NULL;

-- 2. Newsletter Campaigns table for composing & sending broadcasts
CREATE TABLE IF NOT EXISTS newsletter_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject TEXT NOT NULL,
  preview_text TEXT NOT NULL DEFAULT '',
  content_html TEXT NOT NULL DEFAULT '',
  segment_tag TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'sending', 'sent', 'partial', 'failed')),
  recipient_count INT NOT NULL DEFAULT 0,
  sent_count INT NOT NULL DEFAULT 0,
  failed_count INT NOT NULL DEFAULT 0,
  last_error TEXT NOT NULL DEFAULT '',
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_newsletter_campaigns_created
  ON newsletter_campaigns (created_at DESC);

-- 3. Default Mailing List settings in site_config (secrets stay in Render env vars)
INSERT INTO site_config (key, value)
VALUES (
  'mailing',
  '{
    "provider": "brevo",
    "fromName": "Ashish Jain",
    "fromEmail": "ashishjain76@gmail.com",
    "replyTo": "ashishjain76@gmail.com",
    "sendWelcomeEmail": true,
    "welcomeSubject": "Welcome aboard — thanks for subscribing!",
    "welcomeHtml": "<h2>Thanks for subscribing!</h2><p>You will now receive practical essays on AI systems, enterprise architecture, delivery leadership, and curated explainers straight in your inbox.</p><p>No spam — unsubscribe anytime in one click.</p>",
    "footerAddress": "Delhi NCR, India",
    "brevoListId": "",
    "resendAudienceId": "",
    "mailerliteGroupId": "",
    "webhookUrl": ""
  }'::jsonb
)
ON CONFLICT (key) DO NOTHING;

-- 4. Ensure WhatsApp Channel floating button defaults exist under site_config -> general
UPDATE site_config
SET value = jsonb_set(
  value,
  '{whatsapp}',
  COALESCE(
    value->'whatsapp',
    '{
      "enabled": false,
      "channelUrl": "",
      "label": "WhatsApp Channel",
      "tooltip": "Join my WhatsApp Channel for instant updates",
      "position": "bottom-right",
      "showScrollTop": true,
      "directChatEnabled": false,
      "chatNumber": "",
      "chatPrefill": "Hi Ashish, I visited your website and would like to connect."
    }'::jsonb
  ),
  true
),
updated_at = NOW()
WHERE key = 'general';
