import { Router } from 'express';
import pool from '../db.js';
import { cleanArticleHtml } from '../utils/slugify.js';
import {
  buildEmailHtml,
  canSendDirectEmail,
  getMailingConfig,
  sendEmail,
  syncSubscriberToExternalProvider,
} from '../utils/mailer.js';

const router = Router();

// Status of env-based secrets (never returns secret strings, only booleans)
router.get('/status', async (_req, res) => {
  try {
    const cfg = await getMailingConfig();
    res.json({
      provider: cfg.provider,
      canSendDirect: canSendDirectEmail(cfg),
      envSecretsPresent: {
        brevo: Boolean(process.env.BREVO_API_KEY),
        resend: Boolean(process.env.RESEND_API_KEY),
        mailchimp: Boolean(process.env.MAILCHIMP_API_KEY),
        kit: Boolean(process.env.KIT_API_KEY),
        smtp: Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS),
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// List all subscribers
router.get('/subscribers', async (req, res) => {
  try {
    const { status, q } = req.query;
    const cond = [];
    const params = [];
    if (status && status !== 'all') {
      params.push(status);
      cond.push(`status = $${params.length}`);
    }
    if (q) {
      params.push(`%${q}%`);
      cond.push(`(email ILIKE $${params.length} OR name ILIKE $${params.length})`);
    }
    const where = cond.length ? `WHERE ${cond.join(' AND ')}` : '';
    const { rows } = await pool.query(
      `SELECT id, email, name, status, source, external_id, created_at, unsubscribed_at
       FROM newsletter_subscribers ${where}
       ORDER BY created_at DESC`,
      params
    );
    res.json({ subscribers: rows });
  } catch (err) {
    console.error('List subscribers error:', err);
    res.status(500).json({ error: 'Failed to load subscribers. Run server/db/migration_v3_mailing.sql on Neon.' });
  }
});

// Manually add or bulk import subscribers (CSV lines or single email)
router.post('/subscribers/import', async (req, res) => {
  try {
    const { entries = [], syncExternal = false } = req.body || {};
    if (!Array.isArray(entries) || entries.length === 0) {
      return res.status(400).json({ error: 'Provide at least one email address to import.' });
    }
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    let imported = 0;
    let skipped = 0;
    const cfg = syncExternal ? await getMailingConfig() : null;

    for (const item of entries.slice(0, 500)) {
      const email = String(item?.email || '').trim().toLowerCase();
      const name = String(item?.name || '').trim();
      if (!emailRe.test(email)) {
        skipped += 1;
        continue;
      }
      await pool.query(
        `INSERT INTO newsletter_subscribers (email, name, status, source)
         VALUES ($1, $2, 'active', 'admin_import')
         ON CONFLICT (email) DO UPDATE SET
           status = 'active',
           name = COALESCE(NULLIF(EXCLUDED.name, ''), newsletter_subscribers.name),
           unsubscribed_at = NULL`,
        [email, name]
      );
      if (syncExternal && cfg) {
        syncSubscriberToExternalProvider({ email, name }, cfg).catch(() => {});
      }
      imported += 1;
    }
    res.json({ imported, skipped });
  } catch (err) {
    console.error('Import subscribers error:', err);
    res.status(500).json({ error: 'Failed to import subscribers' });
  }
});

router.patch('/subscribers/:id', async (req, res) => {
  try {
    const { status } = req.body || {};
    if (!['active', 'unsubscribed'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    const { rows } = await pool.query(
      `UPDATE newsletter_subscribers
       SET status = $1, unsubscribed_at = CASE WHEN $1 = 'unsubscribed' THEN NOW() ELSE NULL END
       WHERE id = $2
       RETURNING *`,
      [status, req.params.id]
    );
    res.json({ subscriber: rows[0] });
  } catch {
    res.status(500).json({ error: 'Failed to update subscriber' });
  }
});

router.delete('/subscribers/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM newsletter_subscribers WHERE id = $1', [req.params.id]);
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: 'Failed to delete subscriber' });
  }
});

// Campaigns CRUD
router.get('/campaigns', async (_req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM email_campaigns ORDER BY created_at DESC LIMIT 50');
    res.json({ campaigns: rows });
  } catch (err) {
    console.error('List campaigns error:', err);
    res.status(500).json({ error: 'Failed to load campaigns. Run server/db/migration_v3_mailing.sql on Neon.' });
  }
});

router.post('/campaigns', async (req, res) => {
  try {
    const { subject, preview_text = '', content_html = '' } = req.body || {};
    if (!subject?.trim()) return res.status(400).json({ error: 'Campaign subject is required.' });
    const clean = cleanArticleHtml(content_html);
    const { rows } = await pool.query(
      `INSERT INTO email_campaigns (subject, preview_text, content_html, status)
       VALUES ($1, $2, $3, 'draft') RETURNING *`,
      [subject.trim(), preview_text.trim(), clean]
    );
    res.status(201).json({ campaign: rows[0] });
  } catch (err) {
    console.error('Create campaign error:', err);
    res.status(500).json({ error: 'Failed to save campaign draft' });
  }
});

router.put('/campaigns/:id', async (req, res) => {
  try {
    const { subject, preview_text = '', content_html = '' } = req.body || {};
    if (!subject?.trim()) return res.status(400).json({ error: 'Subject is required.' });
    const clean = cleanArticleHtml(content_html);
    const { rows } = await pool.query(
      `UPDATE email_campaigns
       SET subject = $1, preview_text = $2, content_html = $3, updated_at = NOW()
       WHERE id = $4 RETURNING *`,
      [subject.trim(), preview_text.trim(), clean, req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Campaign not found' });
    res.json({ campaign: rows[0] });
  } catch {
    res.status(500).json({ error: 'Failed to update campaign' });
  }
});

router.delete('/campaigns/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM email_campaigns WHERE id = $1', [req.params.id]);
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: 'Failed to delete campaign' });
  }
});

// Send a test email to admin or specified address
router.post('/test-email', async (req, res) => {
  try {
    const cfg = await getMailingConfig();
    const to = (req.body?.to || req.admin?.email || cfg.fromEmail).trim();
    const subject = req.body?.subject?.trim() || `[Test] ${cfg.siteName} Mailing List Verification`;
    const bodyHtml =
      req.body?.content_html?.trim() ||
      `<h2>Your Mailing List Works!</h2><p>This test email was sent via <strong>${cfg.provider.toUpperCase()}</strong> from <strong>${cfg.siteName}</strong>.</p>`;

    const html = buildEmailHtml({
      subject,
      previewText: req.body?.preview_text || 'Test verification email',
      bodyHtml,
      siteName: cfg.siteName,
      siteUrl: cfg.siteUrl,
      unsubscribeUrl: `${cfg.siteUrl || ''}/unsubscribe?token=test-preview`,
    });

    const result = await sendEmail({ to, subject, html }, cfg);
    res.json({ ok: true, to, provider: cfg.provider, messageId: result.id });
  } catch (err) {
    console.error('Test email failed:', err);
    res.status(400).json({ error: err.message });
  }
});

// Broadcast a campaign to all active subscribers
router.post('/campaigns/:id/send', async (req, res) => {
  try {
    const cfg = await getMailingConfig();
    if (!canSendDirectEmail(cfg)) {
      return res.status(400).json({
        error: `Email sending is not configured yet. Select Brevo, Resend, or SMTP under Provider Setup and add your API key / SMTP credentials.`,
      });
    }

    const campRes = await pool.query('SELECT * FROM email_campaigns WHERE id = $1', [req.params.id]);
    const campaign = campRes.rows[0];
    if (!campaign) return res.status(404).json({ error: 'Campaign not found' });

    const subsRes = await pool.query(
      "SELECT id, email, name, unsubscribe_token FROM newsletter_subscribers WHERE status = 'active' ORDER BY created_at ASC"
    );
    const recipients = subsRes.rows;
    if (recipients.length === 0) {
      return res.status(400).json({ error: 'No active subscribers found.' });
    }

    await pool.query(
      "UPDATE email_campaigns SET status = 'sending', provider = $1, recipient_count = $2, updated_at = NOW() WHERE id = $3",
      [cfg.provider, recipients.length, campaign.id]
    );

    let sentCount = 0;
    let failedCount = 0;
    const errors = [];

    for (const sub of recipients) {
      try {
        const unsubUrl = `${cfg.siteUrl || ''}/unsubscribe?token=${encodeURIComponent(sub.unsubscribe_token)}`;
        const html = buildEmailHtml({
          subject: campaign.subject,
          previewText: campaign.preview_text,
          bodyHtml: campaign.content_html,
          siteName: cfg.siteName,
          siteUrl: cfg.siteUrl,
          unsubscribeUrl: unsubUrl,
        });
        await sendEmail({ to: sub.email, toName: sub.name, subject: campaign.subject, html }, cfg);
        sentCount += 1;
      } catch (err) {
        failedCount += 1;
        if (errors.length < 10) errors.push(`${sub.email}: ${err.message}`);
      }
    }

    const finalStatus = sentCount > 0 ? 'sent' : 'failed';
    const updated = await pool.query(
      `UPDATE email_campaigns
       SET status = $1, sent_count = $2, failed_count = $3, error_log = $4, sent_at = NOW(), updated_at = NOW()
       WHERE id = $5 RETURNING *`,
      [finalStatus, sentCount, failedCount, errors.join('\n'), campaign.id]
    );

    res.json({ campaign: updated.rows[0] });
  } catch (err) {
    console.error('Campaign broadcast error:', err);
    res.status(500).json({ error: err.message || 'Broadcast failed' });
  }
});

export default router;
