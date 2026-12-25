import crypto from 'crypto';
import nodemailer from 'nodemailer';
import pool from '../db.js';

export function generateUnsubscribeToken() {
  return crypto.randomBytes(24).toString('hex');
}

export function getProviderEnvStatus() {
  return {
    brevo: Boolean(process.env.BREVO_API_KEY?.trim()),
    resend: Boolean(process.env.RESEND_API_KEY?.trim()),
    smtp: Boolean(process.env.SMTP_HOST?.trim() && process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim()),
    mailerlite: Boolean(process.env.MAILERLITE_API_KEY?.trim()),
  };
}

export async function getMailingSettings() {
  const { rows } = await pool.query(
    "SELECT key, value FROM site_config WHERE key IN ('mailing', 'general')"
  );
  const map = {};
  for (const r of rows) map[r.key] = r.value;
  const general = map.general || {};
  const mailing = map.mailing || {};

  return {
    provider: mailing.provider || 'brevo',
    fromName: mailing.fromName || general.siteName || 'Ashish Jain',
    fromEmail: mailing.fromEmail || general.contactEmail || process.env.ADMIN_EMAIL || 'ashishjain76@gmail.com',
    replyTo: mailing.replyTo || mailing.fromEmail || general.contactEmail || '',
    sendWelcomeEmail: mailing.sendWelcomeEmail !== false,
    welcomeSubject: mailing.welcomeSubject || `Welcome to ${general.siteName || 'our newsletter'}!`,
    welcomeHtml:
      mailing.welcomeHtml ||
      '<h2>Thanks for subscribing!</h2><p>You will receive new articles and practical insights directly in your inbox.</p>',
    footerAddress: mailing.footerAddress || '',
    brevoListId: mailing.brevoListId || '',
    resendAudienceId: mailing.resendAudienceId || '',
    mailerliteGroupId: mailing.mailerliteGroupId || '',
    webhookUrl: mailing.webhookUrl || '',
    siteName: general.siteName || 'Ashish Jain',
    siteUrl: (general.siteUrl || '').replace(/\/$/, ''),
    logoUrl: general.logoUrl || '',
    punchline: general.punchline || '',
  };
}

export function wrapEmailHtml({ bodyHtml, previewText = '', unsubscribeUrl = '', settings }) {
  const siteName = settings?.siteName || 'Newsletter';
  const siteUrl = settings?.siteUrl || '#';
  const logoBlock = settings?.logoUrl
    ? `<img src="${settings.logoUrl}" alt="${siteName}" style="max-height:42px;max-width:200px;display:block;margin:0 auto 6px;" />`
    : `<div style="font-size:22px;font-weight:800;color:#0f172a;letter-spacing:-0.02em;">${siteName}</div>`;

  const punchlineBlock = settings?.punchline
    ? `<div style="font-size:12px;color:#64748b;margin-top:2px;">${settings.punchline}</div>`
    : '';

  const previewSpan = previewText
    ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${previewText}</div>`
    : '';

  const unsubBlock = unsubscribeUrl
    ? `<p style="margin:12px 0 0;">Don't want these emails? <a href="${unsubscribeUrl}" style="color:#2563eb;text-decoration:underline;">Unsubscribe in 1 click</a>.</p>`
    : '';

  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1e293b;">
  ${previewSpan}
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f1f5f9;padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;background-color:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;">
          <tr>
            <td style="padding:28px 28px 20px;text-align:center;border-bottom:1px solid #e2e8f0;">
              <a href="${siteUrl}" style="text-decoration:none;">${logoBlock}</a>
              ${punchlineBlock}
            </td>
          </tr>
          <tr>
            <td style="padding:28px;font-size:15px;line-height:1.7;color:#1e293b;">
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="padding:20px 28px;background-color:#f8fafc;border-top:1px solid #e2e8f0;text-align:center;font-size:12px;color:#64748b;">
              <p style="margin:0;">Sent by <strong>${siteName}</strong>${settings?.footerAddress ? ` · ${settings.footerAddress}` : ''}</p>
              ${unsubBlock}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendEmail({ to, toName = '', subject, html, text = '', settings: passedSettings }) {
  const settings = passedSettings || (await getMailingSettings());
  const provider = (settings.provider || 'brevo').toLowerCase();
  const fromName = settings.fromName || 'ThinkPress';
  const fromEmail = settings.fromEmail;
  const replyTo = settings.replyTo || fromEmail;

  if (!fromEmail) {
    throw new Error('Configure "From Email" in Admin -> Mailing List -> Provider Settings.');
  }

  if (provider === 'brevo') {
    const apiKey = process.env.BREVO_API_KEY?.trim();
    if (!apiKey) throw new Error('BREVO_API_KEY is not set in Render Environment Variables.');
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-key': apiKey,
      },
      body: JSON.stringify({
        sender: { name: fromName, email: fromEmail },
        replyTo: replyTo ? { email: replyTo } : undefined,
        to: [{ email: to, name: toName || undefined }],
        subject,
        htmlContent: html,
        textContent: text || html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.message || `Brevo API error (${res.status})`);
    }
    return { provider: 'brevo', messageId: data.messageId || 'sent' };
  }

  if (provider === 'resend') {
    const apiKey = process.env.RESEND_API_KEY?.trim();
    if (!apiKey) throw new Error('RESEND_API_KEY is not set in Render Environment Variables.');
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        from: `${fromName} <${fromEmail}>`,
        to: [to],
        reply_to: replyTo || undefined,
        subject,
        html,
        text: text || undefined,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.message || `Resend API error (${res.status})`);
    }
    return { provider: 'resend', messageId: data.id || 'sent' };
  }

  if (provider === 'smtp') {
    const host = process.env.SMTP_HOST?.trim();
    const user = process.env.SMTP_USER?.trim();
    const pass = process.env.SMTP_PASS?.trim();
    if (!host || !user || !pass) {
      throw new Error('SMTP_HOST, SMTP_USER, and SMTP_PASS must be set in Render Environment Variables.');
    }
    const port = parseInt(process.env.SMTP_PORT || '587', 10);
    const secure = process.env.SMTP_SECURE === 'true' || port === 465;

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
    });

    const info = await transporter.sendMail({
      from: `"${fromName}" <${fromEmail}>`,
      to: toName ? `"${toName}" <${to}>` : to,
      replyTo: replyTo || undefined,
      subject,
      html,
      text: text || html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
    });
    return { provider: 'smtp', messageId: info.messageId || 'sent' };
  }

  throw new Error(`Unsupported mail provider: ${provider}`);
}

// Syncs new subscriber to configured external mailing list provider(s) (non-blocking)
export async function syncSubscriberToExternalProviders({ email, name = '', source = 'website', tags = [] }) {
  const settings = await getMailingSettings();
  const results = [];

  // 1. Brevo Contacts Sync
  if (process.env.BREVO_API_KEY?.trim() && settings.brevoListId) {
    const listIdNum = parseInt(String(settings.brevoListId).trim(), 10);
    if (!Number.isNaN(listIdNum)) {
      try {
        const res = await fetch('https://api.brevo.com/v3/contacts', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'api-key': process.env.BREVO_API_KEY.trim(),
          },
          body: JSON.stringify({
            email,
            attributes: name ? { FIRSTNAME: name } : undefined,
            listIds: [listIdNum],
            updateEnabled: true,
          }),
        });
        results.push({ provider: 'brevo', ok: res.ok });
      } catch (e) {
        results.push({ provider: 'brevo', ok: false, error: e.message });
      }
    }
  }

  // 2. Resend Audience Sync
  if (process.env.RESEND_API_KEY?.trim() && settings.resendAudienceId) {
    try {
      const res = await fetch(
        `https://api.resend.com/audiences/${encodeURIComponent(settings.resendAudienceId.trim())}/contacts`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${process.env.RESEND_API_KEY.trim()}`,
          },
          body: JSON.stringify({
            email,
            first_name: name || undefined,
            unsubscribed: false,
          }),
        }
      );
      results.push({ provider: 'resend', ok: res.ok });
    } catch (e) {
      results.push({ provider: 'resend', ok: false, error: e.message });
    }
  }

  // 3. MailerLite Subscriber Sync
  if (process.env.MAILERLITE_API_KEY?.trim()) {
    try {
      const payload = {
        email,
        fields: name ? { name } : undefined,
        groups: settings.mailerliteGroupId ? [String(settings.mailerliteGroupId).trim()] : undefined,
      };
      const res = await fetch('https://connect.mailerlite.com/api/subscribers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.MAILERLITE_API_KEY.trim()}`,
        },
        body: JSON.stringify(payload),
      });
      results.push({ provider: 'mailerlite', ok: res.ok });
    } catch (e) {
      results.push({ provider: 'mailerlite', ok: false, error: e.message });
    }
  }

  // 4. Generic Webhook (Zapier / Make / n8n / Listmonk / Mailchimp bridge)
  if (settings.webhookUrl && /^https?:\/\//i.test(settings.webhookUrl)) {
    try {
      const res = await fetch(settings.webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event: 'subscriber.created', email, name, source, tags, ts: new Date().toISOString() }),
      });
      results.push({ provider: 'webhook', ok: res.ok });
    } catch (e) {
      results.push({ provider: 'webhook', ok: false, error: e.message });
    }
  }

  return results;
}

export async function sendWelcomeEmailIfEnabled({ email, name = '', unsubscribeToken = '' }) {
  try {
    const settings = await getMailingSettings();
    if (!settings.sendWelcomeEmail) return;
    const envStatus = getProviderEnvStatus();
    if (!envStatus[settings.provider]) return;

    const unsubUrl =
      settings.siteUrl && unsubscribeToken
        ? `${settings.siteUrl}/unsubscribe?token=${encodeURIComponent(unsubscribeToken)}`
        : '';

    const html = wrapEmailHtml({
      bodyHtml: settings.welcomeHtml,
      previewText: settings.welcomeSubject,
      unsubscribeUrl: unsubUrl,
      settings,
    });

    await sendEmail({
      to: email,
      toName: name,
      subject: settings.welcomeSubject,
      html,
      settings,
    });
  } catch (err) {
    console.warn('Welcome email skipped/failed:', err.message);
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function buildPostNewsletterHtml(post, settings) {
  const siteUrl = (settings?.siteUrl || '').replace(/\/$/, '');
  const postUrl = siteUrl ? `${siteUrl}/blog/${post.slug}` : `/blog/${post.slug}`;
  const coverBlock = post.cover_image
    ? `<p style="margin:0 0 20px;"><img src="${post.cover_image}" alt="${post.title}" style="width:100%;max-width:560px;border-radius:12px;display:block;" /></p>`
    : '';
  const categoryBadge = post.category
    ? `<div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#2563eb;margin-bottom:8px;">${post.category}</div>`
    : '';

  return `
    ${coverBlock}
    ${categoryBadge}
    <h1 style="margin:0 0 12px;font-size:26px;line-height:1.25;color:#0f172a;">${post.title}</h1>
    ${post.excerpt ? `<p style="font-size:16px;color:#475569;margin:0 0 20px;"><strong>${post.excerpt}</strong></p>` : ''}
    ${post.content_html || ''}
    <p style="margin:28px 0 0;">
      <a href="${postUrl}" style="display:inline-block;background:#2563eb;color:#ffffff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:600;font-size:14px;">Read &amp; Comment on the Website &rarr;</a>
    </p>
  `;
}

export async function broadcastPostToSubscribers({ post, segmentTag = '', subjectOverride = '' }) {
  const settings = await getMailingSettings();
  const envStatus = getProviderEnvStatus();

  if (!envStatus[settings.provider]) {
    return {
      ok: false,
      skipped: true,
      error: `Mail provider "${settings.provider}" is not configured in Render Environment Variables yet. Post was saved, but no emails were sent.`,
      recipientCount: 0,
      sentCount: 0,
      failedCount: 0,
    };
  }

  const params = [];
  let where = "status = 'active'";
  const cleanTag = String(segmentTag || '').trim();
  if (cleanTag) {
    params.push(cleanTag);
    where += ` AND $${params.length} = ANY(tags)`;
  }

  const subsRes = await pool.query(
    `SELECT id, email, name, unsubscribe_token FROM newsletter_subscribers WHERE ${where}`,
    params
  );
  const recipients = subsRes.rows;

  if (recipients.length === 0) {
    return {
      ok: false,
      skipped: true,
      error: cleanTag
        ? `No active subscribers found with tag "${cleanTag}". Post was saved without sending emails.`
        : 'No active subscribers in your mailing list yet. Post was saved without sending emails.',
      recipientCount: 0,
      sentCount: 0,
      failedCount: 0,
    };
  }

  const subject = String(subjectOverride || '').trim() || `New Article: ${post.title}`;
  const previewText = post.excerpt || post.seo_description || post.title;
  const bodyHtml = buildPostNewsletterHtml(post, settings);

  // Record campaign in newsletter_campaigns so it appears in Mailing List Studio history
  let campaignId = null;
  try {
    const campIns = await pool.query(
      `INSERT INTO newsletter_campaigns (subject, preview_text, content_html, segment_tag, status, recipient_count)
       VALUES ($1, $2, $3, $4, 'sending', $5)
       RETURNING id`,
      [subject, previewText, bodyHtml, cleanTag, recipients.length]
    );
    campaignId = campIns.rows[0]?.id || null;
  } catch (err) {
    console.warn('Could not log campaign row (run migration_v3.sql):', err.message);
  }

  let sentCount = 0;
  let failedCount = 0;
  let lastError = '';

  for (const sub of recipients) {
    let token = sub.unsubscribe_token;
    if (!token) {
      token = generateUnsubscribeToken();
      await pool.query('UPDATE newsletter_subscribers SET unsubscribe_token = $1 WHERE id = $2', [token, sub.id]).catch(() => {});
    }

    const unsubUrl = settings.siteUrl
      ? `${settings.siteUrl}/unsubscribe?token=${encodeURIComponent(token)}`
      : '';

    const personalized = bodyHtml.replace(/\{\{\s*name\s*\}\}/gi, sub.name || 'there');
    const wrapped = wrapEmailHtml({
      bodyHtml: personalized,
      previewText,
      unsubscribeUrl: unsubUrl,
      settings,
    });

    try {
      await sendEmail({
        to: sub.email,
        toName: sub.name || '',
        subject,
        html: wrapped,
        settings,
      });
      sentCount += 1;
    } catch (err) {
      failedCount += 1;
      lastError = `${sub.email}: ${err.message}`;
    }

    await sleep(120);
  }

  const finalStatus = failedCount === 0 ? 'sent' : sentCount > 0 ? 'partial' : 'failed';
  if (campaignId) {
    await pool
      .query(
        `UPDATE newsletter_campaigns
         SET status = $1, sent_count = $2, failed_count = $3, last_error = $4, sent_at = NOW(), updated_at = NOW()
         WHERE id = $5`,
        [finalStatus, sentCount, failedCount, lastError.slice(0, 500), campaignId]
      )
      .catch(() => {});
  }

  return {
    ok: sentCount > 0,
    skipped: false,
    status: finalStatus,
    campaignId,
    subject,
    recipientCount: recipients.length,
    sentCount,
    failedCount,
    error: lastError,
  };
}
