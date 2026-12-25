import nodemailer from 'nodemailer';
import pool from '../db.js';

export async function getMailingConfig() {
  const { rows } = await pool.query(
    "SELECT key, value FROM site_config WHERE key IN ('integrations', 'general')"
  );
  const map = {};
  for (const r of rows) map[r.key] = r.value;
  const general = map.general || {};
  const ml = map.integrations?.mailingList || {};
  return {
    siteName: general.siteName || 'Ashish Jain',
    siteUrl: (general.siteUrl || '').replace(/\/$/, ''),
    provider: (ml.provider || 'none').toLowerCase(),
    fromName: ml.fromName || general.ownerName || general.siteName || 'Ashish Jain',
    fromEmail: ml.fromEmail || general.contactEmail || process.env.ADMIN_EMAIL || 'ashishjain76@gmail.com',
    replyTo: ml.replyTo || ml.fromEmail || general.contactEmail || '',
    welcomeEmailEnabled: Boolean(ml.welcomeEmailEnabled),
    welcomeSubject: ml.welcomeSubject || `Welcome to ${general.siteName || 'our newsletter'}!`,
    welcomeHtml:
      ml.welcomeHtml ||
      '<p>Thanks for subscribing! Expect practical breakdowns whenever a new article drops.</p>',
    brevoApiKey: (process.env.BREVO_API_KEY || ml.brevoApiKey || '').trim(),
    brevoListId: String(ml.brevoListId || '').trim(),
    resendApiKey: (process.env.RESEND_API_KEY || ml.resendApiKey || '').trim(),
    resendAudienceId: String(ml.resendAudienceId || '').trim(),
    mailchimpApiKey: (process.env.MAILCHIMP_API_KEY || ml.mailchimpApiKey || '').trim(),
    mailchimpAudienceId: String(ml.mailchimpAudienceId || '').trim(),
    mailchimpServerPrefix: String(ml.mailchimpServerPrefix || '').trim(),
    kitApiKey: (process.env.KIT_API_KEY || ml.kitApiKey || '').trim(),
    kitFormId: String(ml.kitFormId || '').trim(),
    smtpHost: (process.env.SMTP_HOST || ml.smtpHost || '').trim(),
    smtpPort: Number(process.env.SMTP_PORT || ml.smtpPort || 587),
    smtpSecure: Boolean(ml.smtpSecure || Number(process.env.SMTP_PORT || ml.smtpPort) === 465),
    smtpUser: (process.env.SMTP_USER || ml.smtpUser || '').trim(),
    smtpPass: (process.env.SMTP_PASS || ml.smtpPass || '').trim(),
  };
}

export function buildEmailHtml({ subject, previewText = '', bodyHtml, siteName, siteUrl, unsubscribeUrl }) {
  const safePreview = previewText
    ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${previewText}</div>`
    : '';
  const unsubBlock = unsubscribeUrl
    ? `<a href="${unsubscribeUrl}" style="color:#64748b;text-decoration:underline;">Unsubscribe in 1 click</a>`
    : '';
  return `<!doctype html>
<html>
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /><title>${subject}</title></head>
<body style="margin:0;padding:0;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
  ${safePreview}
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f8fafc;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="padding:24px 28px;border-bottom:1px solid #e2e8f0;background:#0f172a;color:#ffffff;">
              <a href="${siteUrl || '#'}" style="color:#ffffff;text-decoration:none;font-weight:700;font-size:18px;">${siteName}</a>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;font-size:15px;line-height:1.7;color:#1e293b;">
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="padding:18px 28px;border-top:1px solid #e2e8f0;background:#f8fafc;font-size:12px;color:#64748b;text-align:center;">
              You received this email because you subscribed at <a href="${siteUrl || '#'}" style="color:#2563eb;text-decoration:none;">${siteName}</a>.
              ${unsubBlock ? `<br/><br/>${unsubBlock}` : ''}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

// Sync a subscriber to the configured external mailing list provider (Brevo / Resend / Mailchimp / Kit)
export async function syncSubscriberToExternalProvider({ email, name = '' }, cfgOverride = null) {
  const cfg = cfgOverride || (await getMailingConfig());

  if (cfg.provider === 'brevo' && cfg.brevoApiKey) {
    const payload = {
      email,
      updateEnabled: true,
      attributes: name ? { FIRSTNAME: name } : undefined,
      listIds: cfg.brevoListId ? [Number(cfg.brevoListId)].filter((n) => !Number.isNaN(n)) : undefined,
    };
    const res = await fetch('https://api.brevo.com/v3/contacts', {
      method: 'POST',
      headers: { 'api-key': cfg.brevoApiKey, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok && res.status !== 204) {
      const txt = await res.text();
      throw new Error(`Brevo contact sync failed (${res.status}): ${txt.slice(0, 200)}`);
    }
    const data = res.status === 204 ? {} : await res.json().catch(() => ({}));
    return { synced: true, provider: 'brevo', externalId: String(data.id || '') };
  }

  if (cfg.provider === 'resend' && cfg.resendApiKey && cfg.resendAudienceId) {
    const [firstName, ...rest] = name.trim().split(' ');
    const res = await fetch(`https://api.resend.com/audiences/${encodeURIComponent(cfg.resendAudienceId)}/contacts`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${cfg.resendApiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email,
        first_name: firstName || undefined,
        last_name: rest.join(' ') || undefined,
        unsubscribed: false,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(`Resend audience sync failed: ${data.message || res.status}`);
    return { synced: true, provider: 'resend', externalId: String(data.id || '') };
  }

  if (cfg.provider === 'mailchimp' && cfg.mailchimpApiKey && cfg.mailchimpAudienceId) {
    const dc = cfg.mailchimpServerPrefix || cfg.mailchimpApiKey.split('-')[1];
    if (!dc) throw new Error('Mailchimp server prefix (e.g. us21) is missing.');
    const auth = Buffer.from(`anystring:${cfg.mailchimpApiKey}`).toString('base64');
    const res = await fetch(`https://${dc}.api.mailchimp.com/3.0/lists/${encodeURIComponent(cfg.mailchimpAudienceId)}/members`, {
      method: 'POST',
      headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email_address: email,
        status: 'subscribed',
        merge_fields: name ? { FNAME: name } : undefined,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok && data.title !== 'Member Exists') {
      throw new Error(`Mailchimp sync failed: ${data.detail || data.title || res.status}`);
    }
    return { synced: true, provider: 'mailchimp', externalId: String(data.id || '') };
  }

  if (cfg.provider === 'kit' && cfg.kitApiKey && cfg.kitFormId) {
    const res = await fetch(`https://api.convertkit.com/v3/forms/${encodeURIComponent(cfg.kitFormId)}/subscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ api_key: cfg.kitApiKey, email, first_name: name || undefined }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(`Kit sync failed: ${data.message || res.status}`);
    return { synced: true, provider: 'kit', externalId: String(data?.subscription?.subscriber?.id || '') };
  }

  return { synced: false, provider: cfg.provider };
}

// Send a single transactional/campaign email via Brevo, Resend, or SMTP
export async function sendEmail({ to, toName = '', subject, html, text = '' }, cfgOverride = null) {
  const cfg = cfgOverride || (await getMailingConfig());
  const plainFallback = text || html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

  if (cfg.provider === 'brevo') {
    if (!cfg.brevoApiKey) throw new Error('BREVO_API_KEY is missing. Set it in Render Environment Variables or Admin.');
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': cfg.brevoApiKey, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        sender: { name: cfg.fromName, email: cfg.fromEmail },
        replyTo: cfg.replyTo ? { email: cfg.replyTo } : undefined,
        to: [{ email: to, name: toName || undefined }],
        subject,
        htmlContent: html,
        textContent: plainFallback,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(`Brevo send failed: ${data.message || res.status}`);
    return { ok: true, id: data.messageId || '' };
  }

  if (cfg.provider === 'resend') {
    if (!cfg.resendApiKey) throw new Error('RESEND_API_KEY is missing. Set it in Render Environment Variables or Admin.');
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${cfg.resendApiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: `${cfg.fromName} <${cfg.fromEmail}>`,
        reply_to: cfg.replyTo || undefined,
        to: [to],
        subject,
        html,
        text: plainFallback,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(`Resend send failed: ${data.message || res.status}`);
    return { ok: true, id: data.id || '' };
  }

  if (cfg.provider === 'smtp') {
    if (!cfg.smtpHost || !cfg.smtpUser || !cfg.smtpPass) {
      throw new Error('SMTP credentials incomplete. Configure SMTP_HOST, SMTP_USER, and SMTP_PASS.');
    }
    const transporter = nodemailer.createTransport({
      host: cfg.smtpHost,
      port: cfg.smtpPort || 587,
      secure: cfg.smtpSecure,
      auth: { user: cfg.smtpUser, pass: cfg.smtpPass },
    });
    const info = await transporter.sendMail({
      from: `"${cfg.fromName}" <${cfg.fromEmail}>`,
      replyTo: cfg.replyTo || undefined,
      to: toName ? `"${toName}" <${to}>` : to,
      subject,
      html,
      text: plainFallback,
    });
    return { ok: true, id: info.messageId || '' };
  }

  throw new Error(
    `Direct email sending requires provider set to Brevo, Resend, or SMTP (currently "${cfg.provider}").`
  );
}

export function canSendDirectEmail(cfg) {
  if (cfg.provider === 'brevo') return Boolean(cfg.brevoApiKey);
  if (cfg.provider === 'resend') return Boolean(cfg.resendApiKey);
  if (cfg.provider === 'smtp') return Boolean(cfg.smtpHost && cfg.smtpUser && cfg.smtpPass);
  return false;
}
