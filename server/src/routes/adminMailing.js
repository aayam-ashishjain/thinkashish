import { Router } from 'express';
import pool from '../db.js';
import { cleanArticleHtml } from '../utils/slugify.js';
import {
  generateUnsubscribeToken,
  getMailingSettings,
  getProviderEnvStatus,
  sendEmail,
  syncSubscriberToExternalProviders,
  wrapEmailHtml,
} from '../utils/mailer.js';

const router = Router();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Mailing list overview + configured Render env status
router.get('/status', async (_req, res) => {
  try {
    const [settings, subStats, campStats] = await Promise.all([
      getMailingSettings(),
      pool.query(`
        SELECT
          COUNT(*)::int AS total_subscribers,
          COUNT(*) FILTER (WHERE status = 'active')::int AS active_subscribers,
          COUNT(*) FILTER (WHERE status = 'unsubscribed')::int AS unsubscribed_count
        FROM newsletter_subscribers
      `),
      pool
        .query(`SELECT COUNT(*)::int AS total_campaigns, COALESCE(SUM(sent_count), 0)::int AS total_emails_sent FROM newsletter_campaigns`)
        .catch(() => ({ rows: [{ total_campaigns: 0, total_emails_sent: 0 }] })),
    ]);

    res.json({
      settings,
      envStatus: getProviderEnvStatus(),
      stats: {
        ...subStats.rows[0],
        ...campStats.rows[0],
      },
    });
  } catch (err) {
    console.error('Mailing status error:', err);
    res.status(500).json({ error: 'Failed to load mailing status. Run server/db/migration_v3.sql on Neon DB.' });
  }
});

// Subscribers CRUD & Bulk Import
router.get('/subscribers', async (req, res) => {
  try {
    const { status, q } = req.query;
    const cond = [];
    const params = [];
    if (status && status !== 'all') {
      params.push(status);
      cond.push(`status = $${params.length}`);
    }
    if (q?.trim()) {
      params.push(`%${q.trim()}%`);
      cond.push(`(email ILIKE $${params.length} OR name ILIKE $${params.length})`);
    }
    const where = cond.length ? `WHERE ${cond.join(' AND ')}` : '';
    const { rows } = await pool.query(
      `SELECT id, email, name, status, COALESCE(tags, '{}') AS tags, COALESCE(source, 'website') AS source, created_at, unsubscribed_at
       FROM newsletter_subscribers
       ${where}
       ORDER BY created_at DESC`,
      params
    );
    res.json({ subscribers: rows });
  } catch (err) {
    console.error('List subscribers error:', err);
    res.status(500).json({ error: 'Failed to load subscribers' });
  }
});

router.post('/subscribers', async (req, res) => {
  try {
    const { email, name = '', tags = [] } = req.body || {};
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ error: 'Enter a valid email address.' });
    }
    const cleanTags = Array.isArray(tags)
      ? tags.map((t) => String(t).trim()).filter(Boolean)
      : String(tags || '').split(',').map((t) => t.trim()).filter(Boolean);
    const token = generateUnsubscribeToken();

    const { rows } = await pool.query(
      `INSERT INTO newsletter_subscribers (email, name, status, tags, source, unsubscribe_token)
       VALUES ($1, $2, 'active', $3, 'admin', $4)
       ON CONFLICT (email) DO UPDATE SET
         status = 'active',
         name = COALESCE(NULLIF(EXCLUDED.name, ''), newsletter_subscribers.name),
         tags = CASE WHEN array_length(EXCLUDED.tags, 1) > 0 THEN EXCLUDED.tags ELSE newsletter_subscribers.tags END,
         unsubscribe_token = COALESCE(newsletter_subscribers.unsubscribe_token, EXCLUDED.unsubscribe_token)
       RETURNING *`,
      [cleanEmail, String(name).trim(), cleanTags, token]
    );

    syncSubscriberToExternalProviders({ email: cleanEmail, name: String(name).trim(), source: 'admin', tags: cleanTags }).catch(() => {});
    res.status(201).json({ subscriber: rows[0] });
  } catch (err) {
    console.error('Add subscriber error:', err);
    res.status(500).json({ error: 'Failed to add subscriber' });
  }
});

router.post('/subscribers/import', async (req, res) => {
  try {
    const { rawText = '', defaultTag = '' } = req.body || {};
    const lines = String(rawText)
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length === 0) {
      return res.status(400).json({ error: 'Paste at least one email address (or email,name per line).' });
    }

    let imported = 0;
    let skipped = 0;
    const tagArr = defaultTag.trim() ? [defaultTag.trim()] : [];

    for (const line of lines.slice(0, 1000)) {
      const parts = line.split(',').map((s) => s.replace(/^"|"$/g, '').trim());
      const email = (parts.find((p) => p.includes('@')) || '').toLowerCase();
      const name = parts.find((p) => p && !p.includes('@')) || '';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        skipped += 1;
        continue;
      }
      const token = generateUnsubscribeToken();
      await pool.query(
        `INSERT INTO newsletter_subscribers (email, name, status, tags, source, unsubscribe_token)
         VALUES ($1, $2, 'active', $3, 'import', $4)
         ON CONFLICT (email) DO UPDATE SET
           name = COALESCE(NULLIF(EXCLUDED.name, ''), newsletter_subscribers.name),
           unsubscribe_token = COALESCE(newsletter_subscribers.unsubscribe_token, EXCLUDED.unsubscribe_token)`,
        [email, name, tagArr, token]
      );
      imported += 1;
    }

    res.json({ imported, skipped });
  } catch (err) {
    console.error('Import subscribers error:', err);
    res.status(500).json({ error: 'Bulk import failed' });
  }
});

router.patch('/subscribers/:id', async (req, res) => {
  try {
    const { status, name, tags } = req.body || {};
    const cleanTags =
      tags === undefined
        ? null
        : Array.isArray(tags)
          ? tags.map((t) => String(t).trim()).filter(Boolean)
          : String(tags).split(',').map((t) => t.trim()).filter(Boolean);

    const { rows } = await pool.query(
      `UPDATE newsletter_subscribers
       SET status = COALESCE($1, status),
           name = COALESCE($2, name),
           tags = COALESCE($3, tags),
           unsubscribed_at = CASE WHEN $1 = 'unsubscribed' THEN NOW() WHEN $1 = 'active' THEN NULL ELSE unsubscribed_at END
       WHERE id = $4
       RETURNING *`,
      [status || null, name !== undefined ? String(name).trim() : null, cleanTags, req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Subscriber not found' });
    res.json({ subscriber: rows[0] });
  } catch (err) {
    console.error('Update subscriber error:', err);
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

// Campaigns CRUD & Sending
router.get('/campaigns', async (_req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM newsletter_campaigns ORDER BY created_at DESC LIMIT 50');
    res.json({ campaigns: rows });
  } catch (err) {
    console.error('List campaigns error:', err);
    res.status(500).json({ error: 'Failed to load campaigns. Run server/db/migration_v3.sql on Neon DB.' });
  }
});

router.post('/campaigns', async (req, res) => {
  try {
    const { subject, preview_text = '', content_html = '', segment_tag = '' } = req.body || {};
    if (!subject?.trim()) return res.status(400).json({ error: 'Campaign subject is required.' });

    const { rows } = await pool.query(
      `INSERT INTO newsletter_campaigns (subject, preview_text, content_html, segment_tag)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [subject.trim(), String(preview_text).trim(), cleanArticleHtml(content_html), String(segment_tag).trim()]
    );
    res.status(201).json({ campaign: rows[0] });
  } catch (err) {
    console.error('Create campaign error:', err);
    res.status(500).json({ error: 'Failed to save campaign' });
  }
});

router.put('/campaigns/:id', async (req, res) => {
  try {
    const { subject, preview_text = '', content_html = '', segment_tag = '' } = req.body || {};
    if (!subject?.trim()) return res.status(400).json({ error: 'Campaign subject is required.' });

    const { rows } = await pool.query(
      `UPDATE newsletter_campaigns
       SET subject = $1, preview_text = $2, content_html = $3, segment_tag = $4, updated_at = NOW()
       WHERE id = $5
       RETURNING *`,
      [subject.trim(), String(preview_text).trim(), cleanArticleHtml(content_html), String(segment_tag).trim(), req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Campaign not found' });
    res.json({ campaign: rows[0] });
  } catch (err) {
    console.error('Update campaign error:', err);
    res.status(500).json({ error: 'Failed to update campaign' });
  }
});

router.delete('/campaigns/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM newsletter_campaigns WHERE id = $1', [req.params.id]);
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: 'Failed to delete campaign' });
  }
});

// Turn any published blog post into a ready-to-send newsletter campaign draft
router.post('/campaigns/from-post/:postId', async (req, res) => {
  try {
    const [postRes, settings] = await Promise.all([
      pool.query('SELECT * FROM posts WHERE id = $1', [req.params.postId]),
      getMailingSettings(),
    ]);
    const post = postRes.rows[0];
    if (!post) return res.status(404).json({ error: 'Post not found' });

    const postUrl = settings.siteUrl ? `${settings.siteUrl}/blog/${post.slug}` : `/blog/${post.slug}`;
    const coverBlock = post.cover_image
      ? `<p><img src="${post.cover_image}" alt="${post.title}" style="width:100%;max-width:560px;border-radius:12px;" /></p>`
      : '';

    const html = `
      ${coverBlock}
      <h1 style="margin-top:0;">${post.title}</h1>
      ${post.excerpt ? `<p><strong>${post.excerpt}</strong></p>` : ''}
      ${post.content_html}
      <p style="margin-top:24px;">
        <a href="${postUrl}" style="display:inline-block;background:#2563eb;color:#ffffff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:600;">Read &amp; Comment on the Website &rarr;</a>
      </p>
    `;

    res.json({
      draft: {
        subject: post.title,
        preview_text: post.excerpt || '',
        content_html: html,
        segment_tag: '',
      },
    });
  } catch (err) {
    console.error('Campaign from post error:', err);
    res.status(500).json({ error: 'Failed to convert post to newsletter' });
  }
});

// Send a live test email to verify provider credentials
router.post('/test-email', async (req, res) => {
  try {
    const settings = await getMailingSettings();
    const to = (req.body?.to || req.admin?.email || settings.fromEmail || '').trim();
    if (!to) return res.status(400).json({ error: 'Recipient test email is required.' });

    const subject = req.body?.subject?.trim() || `[Test] ${settings.siteName} Mailing List`;
    const bodyHtml =
      req.body?.content_html?.trim() ||
      `<h2>Test email delivered!</h2><p>Your ThinkPress mailing list is wired to <strong>${settings.provider.toUpperCase()}</strong> and ready to send campaigns.</p>`;

    const wrapped = wrapEmailHtml({
      bodyHtml,
      previewText: req.body?.preview_text || subject,
      unsubscribeUrl: settings.siteUrl ? `${settings.siteUrl}/unsubscribe?token=test-preview` : '',
      settings,
    });

    const result = await sendEmail({ to, subject, html: wrapped, settings });
    res.json({ ok: true, to, ...result });
  } catch (err) {
    console.error('Test email error:', err);
    res.status(400).json({ error: err.message });
  }
});

// Broadcast campaign to active subscribers
router.post('/campaigns/:id/send', async (req, res) => {
  try {
    const campRes = await pool.query('SELECT * FROM newsletter_campaigns WHERE id = $1', [req.params.id]);
    const campaign = campRes.rows[0];
    if (!campaign) return res.status(404).json({ error: 'Campaign not found' });

    const settings = await getMailingSettings();
    const envStatus = getProviderEnvStatus();
    if (!envStatus[settings.provider]) {
      return res.status(400).json({
        error: `Selected provider "${settings.provider}" is missing its API key / SMTP credentials in Render Environment Variables.`,
      });
    }

    const params = [];
    let where = "status = 'active'";
    if (campaign.segment_tag?.trim()) {
      params.push(campaign.segment_tag.trim());
      where += ` AND $${params.length} = ANY(tags)`;
    }

    const subsRes = await pool.query(
      `SELECT id, email, name, unsubscribe_token FROM newsletter_subscribers WHERE ${where}`,
      params
    );
    const recipients = subsRes.rows;

    if (recipients.length === 0) {
      return res.status(400).json({ error: 'No active subscribers matched this campaign audience.' });
    }

    await pool.query(
      `UPDATE newsletter_campaigns SET status = 'sending', recipient_count = $1, sent_count = 0, failed_count = 0, last_error = '', updated_at = NOW() WHERE id = $2`,
      [recipients.length, campaign.id]
    );

    let sentCount = 0;
    let failedCount = 0;
    let lastError = '';

    for (const sub of recipients) {
      let token = sub.unsubscribe_token;
      if (!token) {
        token = generateUnsubscribeToken();
        await pool.query('UPDATE newsletter_subscribers SET unsubscribe_token = $1 WHERE id = $2', [token, sub.id]);
      }

      const unsubUrl = settings.siteUrl
        ? `${settings.siteUrl}/unsubscribe?token=${encodeURIComponent(token)}`
        : '';

      const personalizedBody = campaign.content_html.replace(/\{\{\s*name\s*\}\}/gi, sub.name || 'there');
      const wrapped = wrapEmailHtml({
        bodyHtml: personalizedBody,
        previewText: campaign.preview_text,
        unsubscribeUrl: unsubUrl,
        settings,
      });

      try {
        await sendEmail({
          to: sub.email,
          toName: sub.name || '',
          subject: campaign.subject,
          html: wrapped,
          settings,
        });
        sentCount += 1;
      } catch (err) {
        failedCount += 1;
        lastError = `${sub.email}: ${err.message}`;
      }

      // Gentle throttle (120ms) to respect free-tier API rate limits
      await sleep(120);
    }

    const finalStatus =
      failedCount === 0 ? 'sent' : sentCount > 0 ? 'partial' : 'failed';

    const updated = await pool.query(
      `UPDATE newsletter_campaigns
       SET status = $1, sent_count = $2, failed_count = $3, last_error = $4, sent_at = NOW(), updated_at = NOW()
       WHERE id = $5
       RETURNING *`,
      [finalStatus, sentCount, failedCount, lastError.slice(0, 500), campaign.id]
    );

    res.json({ campaign: updated.rows[0] });
  } catch (err) {
    console.error('Send campaign error:', err);
    res.status(500).json({ error: err.message || 'Campaign broadcast failed' });
  }
});

export default router;
