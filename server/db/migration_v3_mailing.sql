-- Idempotent v5 migration: Mailing List Campaigns, Unsubscribe Tokens & WhatsApp Channel / Integrations config
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Upgrade newsletter_subscribers with unsubscribe token, source, tags, and external sync ID
ALTER TABLE newsletter_subscribers
  ADD COLUMN IF NOT EXISTS unsubscribe_token UUID NOT NULL DEFAULT gen_random_uuid(),
  ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'website',
  ADD COLUMN IF NOT EXISTS external_id TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS tags TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS unsubscribed_at TIMESTAMPTZ;

CREATE UNIQUE INDEX IF NOT EXISTS idx_newsletter_unsub_token
  ON newsletter_subscribers (unsubscribe_token);

-- Email Campaigns table for built-in broadcast newsletters
CREATE TABLE IF NOT EXISTS email_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject TEXT NOT NULL,
  preview_text TEXT NOT NULL DEFAULT '',
  content_html TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'sending', 'sent', 'failed')),
  provider TEXT NOT NULL DEFAULT 'none',
  recipient_count INT NOT NULL DEFAULT 0,
  sent_count INT NOT NULL DEFAULT 0,
  failed_count INT NOT NULL DEFAULT 0,
  error_log TEXT NOT NULL DEFAULT '',
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_email_campaigns_created
  ON email_campaigns (created_at DESC);

-- Seed default integrations config (WhatsApp Channel Floating Button + Mailing List)
INSERT INTO site_config (key, value)
VALUES (
  'integrations',
  '{
    "whatsapp": {
      "enabled": true,
      "channelUrl": "",
      "channelLabel": "Join WhatsApp Channel",
      "showDirectChat": false,
      "phoneNumber": "",
      "prefillMessage": "Hi! I read your site and would like to connect.",
      "position": "right",
      "showNewsletterFab": true,
      "showScrollTop": true
    },
    "mailingList": {
      "provider": "none",
      "fromName": "Ashish Jain",
      "fromEmail": "ashishjain76@gmail.com",
      "replyTo": "ashishjain76@gmail.com",
      "welcomeEmailEnabled": true,
      "welcomeSubject": "Welcome aboard!",
      "welcomeHtml": "<p>Thanks for subscribing! You will get practical breakdowns on architecture, AI in production, and investing whenever a new issue drops.</p>",
      "brevoListId": "",
      "resendAudienceId": "",
      "mailchimpAudienceId": "",
      "mailchimpServerPrefix": "",
      "kitFormId": "",
      "smtpHost": "",
      "smtpPort": 587,
      "smtpSecure": false,
      "smtpUser": ""
    }
  }'::jsonb
)
ON CONFLICT (key) DO NOTHING;
