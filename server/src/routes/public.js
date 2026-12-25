import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import pool from '../db.js';
import { generateUnsubscribeToken, sendWelcomeEmailIfEnabled, syncSubscriberToExternalProviders } from '../utils/mailer.js';

const router = Router();

const formLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many submissions. Please wait a few minutes.' },
});

async function getAllConfig() {
  const { rows } = await pool.query('SELECT key, value FROM site_config');
  const map = {};
  for (const row of rows) {
    map[row.key] = row.value;
  }
  return map;
}

async function getManagedCategoriesWithCounts() {
  try {
    const { rows } = await pool.query(`
      SELECT
        c.id,
        c.name,
        c.name AS category,
        c.slug,
        c.description,
        COUNT(p.id)::int AS count
      FROM categories c
      LEFT JOIN posts p
        ON p.category = c.name AND p.type = 'post' AND p.status = 'published'
      GROUP BY c.id, c.name, c.slug, c.description
      ORDER BY c.name ASC
    `);
    return rows;
  } catch {
    // Graceful fallback if migration_v2.sql has not yet been applied
    const { rows } = await pool.query(`
      SELECT category, category AS name, COUNT(*)::int AS count
      FROM posts
      WHERE type = 'post' AND status = 'published'
      GROUP BY category
      ORDER BY count DESC, category ASC
    `);
    return rows;
  }
}

// Single bootstrap payload for frontend hydration
router.get('/bootstrap', async (_req, res) => {
  try {
    const [config, categories] = await Promise.all([
      getAllConfig(),
      getManagedCategoriesWithCounts(),
    ]);
    res.json({
      general: config.general || {},
      theme: config.theme || {},
      adsense: config.adsense || {},
      menus: config.menus || { header: [], footer: [] },
      homepage: config.homepage || { sections: [] },
      categories,
    });
  } catch (err) {
    console.error('Bootstrap error:', err);
    res.status(500).json({ error: 'Failed to load site configuration' });
  }
});

// Edge SEO metadata endpoint consumed by Cloudflare Pages Functions
router.get('/seo', async (req, res) => {
  try {
    const rawPath = String(req.query.path || '/').split('?')[0];
    const config = await getAllConfig();
    const general = config.general || {};
    const adsense = config.adsense || {};
    const siteName = general.siteName || 'Ashish Jain';
    const siteUrl = (general.siteUrl || '').replace(/\/$/, '');
    const defaultTitle = general.seo?.defaultTitle || `${siteName} — ${general.punchline || general.tagline || ''}`;
    const defaultDesc = general.seo?.defaultDescription || general.ownerBio || '';
    const defaultImage = general.seo?.defaultOgImage || general.logoUrl || general.ownerAvatar || '';

    let meta = {
      title: defaultTitle,
      description: defaultDesc,
      image: defaultImage,
      type: 'website',
      canonical: `${siteUrl}${rawPath === '/' ? '' : rawPath}`,
      adsenseEnabled: Boolean(adsense.enabled && adsense.publisherId),
      adsensePublisherId: adsense.publisherId || '',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'Person',
        name: general.ownerName || siteName,
        url: siteUrl,
        image: general.logoUrl || general.ownerAvatar || undefined,
        description: defaultDesc,
      },
    };

    if (rawPath.startsWith('/blog/') && rawPath.length > 6) {
      const slug = decodeURIComponent(rawPath.replace('/blog/', '').replace(/\/$/, ''));
      const { rows } = await pool.query(
        `SELECT title, slug, excerpt, cover_image, og_image, seo_title, seo_description, canonical_url, published_at, updated_at, category
         FROM posts WHERE type = 'post' AND status = 'published' AND slug = $1`,
        [slug]
      );
      if (rows[0]) {
        const p = rows[0];
        meta.title = `${p.seo_title || p.title} | ${siteName}`;
        meta.description = p.seo_description || p.excerpt || defaultDesc;
        meta.image = p.og_image || p.cover_image || defaultImage;
        meta.type = 'article';
        meta.canonical = p.canonical_url || `${siteUrl}/blog/${p.slug}`;
        meta.jsonLd = {
          '@context': 'https://schema.org',
          '@type': 'BlogPosting',
          headline: p.title,
          description: meta.description,
          image: meta.image || undefined,
          datePublished: p.published_at,
          dateModified: p.updated_at,
          articleSection: p.category,
          author: { '@type': 'Person', name: general.ownerName || siteName },
          mainEntityOfPage: meta.canonical,
        };
      }
    } else if (rawPath.startsWith('/p/') && rawPath.length > 3) {
      const slug = decodeURIComponent(rawPath.replace('/p/', '').replace(/\/$/, ''));
      const { rows } = await pool.query(
        `SELECT title, slug, excerpt, cover_image, og_image, seo_title, seo_description, canonical_url
         FROM posts WHERE type = 'page' AND status = 'published' AND slug = $1`,
        [slug]
      );
      if (rows[0]) {
        const p = rows[0];
        meta.title = `${p.seo_title || p.title} | ${siteName}`;
        meta.description = p.seo_description || p.excerpt || defaultDesc;
        meta.image = p.og_image || p.cover_image || defaultImage;
        meta.canonical = p.canonical_url || `${siteUrl}/p/${p.slug}`;
      }
    } else if (rawPath === '/blog') {
      meta.title = `Blog & Articles | ${siteName}`;
    } else if (rawPath === '/resume') {
      meta.title = `Executive Resume | ${siteName}`;
    } else if (rawPath === '/videos') {
      meta.title = `YouTube Hub | ${siteName}`;
    } else if (rawPath === '/contact') {
      meta.title = `Work With Me | ${siteName}`;
    }

    res.set('Cache-Control', 'public, max-age=300');
    res.json(meta);
  } catch (err) {
    console.error('SEO endpoint error:', err);
    res.status(500).json({ error: 'SEO metadata failed' });
  }
});

router.get('/ads-txt', async (_req, res) => {
  try {
    const { rows } = await pool.query("SELECT value FROM site_config WHERE key = 'adsense'");
    const adsTxt = rows[0]?.value?.adsTxt || '';
    res.type('text/plain').set('Cache-Control', 'public, max-age=600').send(adsTxt);
  } catch {
    res.type('text/plain').send('');
  }
});

router.get('/sitemap-data', async (_req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT type, slug, updated_at, published_at
       FROM posts
       WHERE status = 'published'
       ORDER BY published_at DESC NULLS LAST`
    );
    const { rows: cfg } = await pool.query("SELECT value FROM site_config WHERE key = 'general'");
    res.set('Cache-Control', 'public, max-age=600');
    res.json({
      siteUrl: cfg[0]?.value?.siteUrl || '',
      items: rows,
    });
  } catch (err) {
    console.error('Sitemap error:', err);
    res.status(500).json({ error: 'Failed to generate sitemap data' });
  }
});

// Public blog posts listing with search, category, tag, pagination
router.get('/posts', async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 9));
    const offset = (page - 1) * limit;
    const { category, categories, tag, q, featured } = req.query;

    const conditions = ["type = 'post'", "status = 'published'"];
    const params = [];

    // Support single category (?category=A), repeated (?category=A&category=B), or CSV (?categories=A,B)
    const rawCats = [];
    if (Array.isArray(category)) rawCats.push(...category);
    else if (typeof category === 'string' && category.trim()) rawCats.push(category);

    if (Array.isArray(categories)) rawCats.push(...categories);
    else if (typeof categories === 'string' && categories.trim()) {
      rawCats.push(...categories.split(','));
    }

    const cleanCats = Array.from(new Set(rawCats.map((c) => String(c).trim()).filter(Boolean)));
    if (cleanCats.length === 1) {
      params.push(cleanCats[0]);
      conditions.push(`category = $${params.length}`);
    } else if (cleanCats.length > 1) {
      params.push(cleanCats);
      conditions.push(`category = ANY($${params.length}::text[])`);
    }
    if (tag) {
      params.push(tag);
      conditions.push(`$${params.length} = ANY(tags)`);
    }
    if (featured === 'true') {
      conditions.push('is_featured = TRUE');
    }
    if (q) {
      params.push(`%${q}%`);
      conditions.push(`(title ILIKE $${params.length} OR excerpt ILIKE $${params.length} OR content_html ILIKE $${params.length})`);
    }

    const where = conditions.join(' AND ');
    const countRes = await pool.query(`SELECT COUNT(*)::int AS total FROM posts WHERE ${where}`, params);
    const total = countRes.rows[0].total;

    params.push(limit, offset);
    const { rows } = await pool.query(
      `SELECT id, title, slug, excerpt, cover_image, category, tags, is_featured,
              reading_time_mins, views_count, likes_count, published_at, created_at
       FROM posts
       WHERE ${where}
       ORDER BY is_featured DESC, published_at DESC NULLS LAST, created_at DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    res.json({
      posts: rows,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    console.error('List posts error:', err);
    res.status(500).json({ error: 'Failed to fetch posts' });
  }
});

// Single published blog post + approved comments + related posts
router.get('/posts/:slug', async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT * FROM posts WHERE type = 'post' AND status = 'published' AND slug = $1`,
      [req.params.slug]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Article not found' });

    const post = rows[0];
    const [commentsRes, relatedRes] = await Promise.all([
      pool.query(
        `SELECT id, author_name, body, created_at
         FROM comments
         WHERE post_id = $1 AND status = 'approved'
         ORDER BY created_at DESC`,
        [post.id]
      ),
      pool.query(
        `SELECT id, title, slug, excerpt, cover_image, category, reading_time_mins, published_at
         FROM posts
         WHERE type = 'post' AND status = 'published' AND id != $1
         ORDER BY (category = $2) DESC, published_at DESC
         LIMIT 3`,
        [post.id, post.category]
      ),
    ]);

    res.json({ post, comments: commentsRes.rows, related: relatedRes.rows });
  } catch (err) {
    console.error('Get post error:', err);
    res.status(500).json({ error: 'Failed to load article' });
  }
});

// Single published custom page
router.get('/pages/:slug', async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT * FROM posts WHERE type = 'page' AND status = 'published' AND slug = $1`,
      [req.params.slug]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Page not found' });
    res.json({ page: rows[0] });
  } catch (err) {
    console.error('Get page error:', err);
    res.status(500).json({ error: 'Failed to load page' });
  }
});

// Engagement: Views & Likes
router.post('/posts/:id/view', async (req, res) => {
  try {
    const { rows } = await pool.query(
      `UPDATE posts SET views_count = views_count + 1 WHERE id = $1 RETURNING views_count`,
      [req.params.id]
    );
    res.json({ views_count: rows[0]?.views_count || 0 });
  } catch {
    res.status(400).json({ error: 'Could not record view' });
  }
});

router.post('/posts/:id/like', formLimiter, async (req, res) => {
  try {
    const { rows } = await pool.query(
      `UPDATE posts SET likes_count = likes_count + 1 WHERE id = $1 RETURNING likes_count`,
      [req.params.id]
    );
    res.json({ likes_count: rows[0]?.likes_count || 0 });
  } catch {
    res.status(400).json({ error: 'Could not record like' });
  }
});

// Public comment submission (queued for moderation + honeypot trap)
router.post('/posts/:id/comments', formLimiter, async (req, res) => {
  try {
    const { author_name, author_email, body, website_hp } = req.body || {};
    if (website_hp) {
      return res.status(201).json({ message: 'Comment submitted for review.' });
    }
    if (!author_name?.trim() || !author_email?.trim() || !body?.trim()) {
      return res.status(400).json({ error: 'Name, email, and comment are required.' });
    }
    if (body.trim().length < 4 || body.trim().length > 2000) {
      return res.status(400).json({ error: 'Comment must be between 4 and 2000 characters.' });
    }

    await pool.query(
      `INSERT INTO comments (post_id, author_name, author_email, body, status)
       VALUES ($1, $2, $3, $4, 'pending')`,
      [req.params.id, author_name.trim(), author_email.trim(), body.trim()]
    );
    res.status(201).json({ message: 'Thanks! Your comment is awaiting moderation.' });
  } catch (err) {
    console.error('Comment submit error:', err);
    res.status(500).json({ error: 'Failed to submit comment' });
  }
});

// Public Resume
router.get('/resume', async (_req, res) => {
  try {
    const { rows } = await pool.query("SELECT value FROM site_config WHERE key = 'resume'");
    res.json({ resume: rows[0]?.value || {} });
  } catch {
    res.status(500).json({ error: 'Failed to load resume' });
  }
});

// Public Videos (supports single/multi-category & featured filtering)
router.get('/videos', async (req, res) => {
  try {
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 24));
    const { category, categories, featured } = req.query;
    const conditions = [];
    const params = [];

    const rawCats = [];
    if (Array.isArray(category)) rawCats.push(...category);
    else if (typeof category === 'string' && category.trim()) rawCats.push(category);

    if (Array.isArray(categories)) rawCats.push(...categories);
    else if (typeof categories === 'string' && categories.trim()) {
      rawCats.push(...categories.split(','));
    }

    const cleanCats = Array.from(new Set(rawCats.map((c) => String(c).trim()).filter(Boolean)));
    if (cleanCats.length === 1) {
      params.push(cleanCats[0]);
      conditions.push(`category = $${params.length}`);
    } else if (cleanCats.length > 1) {
      params.push(cleanCats);
      conditions.push(`category = ANY($${params.length}::text[])`);
    }

    if (featured === 'true') {
      conditions.push('is_featured = TRUE');
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    params.push(limit);
    const { rows } = await pool.query(
      `SELECT * FROM videos ${where}
       ORDER BY is_featured DESC, published_at DESC
       LIMIT $${params.length}`,
      params
    );
    res.json({ videos: rows });
  } catch (err) {
    console.error('Videos error:', err);
    res.status(500).json({ error: 'Failed to load videos' });
  }
});

// CRM Lead Submission
router.post('/leads', formLimiter, async (req, res) => {
  try {
    const { name, email, company, inquiry_type, budget_range, message, source_page, website_hp } = req.body || {};
    if (website_hp) {
      return res.status(201).json({ message: 'Inquiry received.' });
    }
    if (!name?.trim() || !email?.trim() || !message?.trim()) {
      return res.status(400).json({ error: 'Name, email, and message are required.' });
    }
    await pool.query(
      `INSERT INTO crm_leads (name, email, company, inquiry_type, budget_range, message, source_page)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        name.trim(),
        email.trim(),
        (company || '').trim(),
        (inquiry_type || 'Consulting').trim(),
        (budget_range || '').trim(),
        message.trim(),
        source_page || '/contact',
      ]
    );
    res.status(201).json({ message: 'Message sent! I will get back to you shortly.' });
  } catch (err) {
    console.error('Lead submit error:', err);
    res.status(500).json({ error: 'Failed to submit inquiry' });
  }
});

// Newsletter Subscription (Neon DB + External Provider Sync + Welcome Email)
router.post('/newsletter', formLimiter, async (req, res) => {
  try {
    const { email, name = '', source = 'website', tags = [], website_hp } = req.body || {};
    if (website_hp) return res.status(201).json({ message: 'Subscribed!' });
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ error: 'Enter a valid email address.' });
    }
    const cleanName = String(name || '').trim();
    const cleanTags = Array.isArray(tags) ? tags.map((t) => String(t).trim()).filter(Boolean) : [];
    const token = generateUnsubscribeToken();

    let savedToken = token;
    try {
      const { rows } = await pool.query(
        `INSERT INTO newsletter_subscribers (email, name, status, tags, source, unsubscribe_token)
         VALUES ($1, $2, 'active', $3, $4, $5)
         ON CONFLICT (email) DO UPDATE SET
           status = 'active',
           unsubscribed_at = NULL,
           name = COALESCE(NULLIF(EXCLUDED.name, ''), newsletter_subscribers.name),
           unsubscribe_token = COALESCE(newsletter_subscribers.unsubscribe_token, EXCLUDED.unsubscribe_token)
         RETURNING unsubscribe_token`,
        [cleanEmail, cleanName, cleanTags, String(source || 'website').slice(0, 60), token]
      );
      savedToken = rows[0]?.unsubscribe_token || token;
    } catch {
      // Fallback if migration_v3.sql has not been applied yet
      await pool.query(
        `INSERT INTO newsletter_subscribers (email, name, status)
         VALUES ($1, $2, 'active')
         ON CONFLICT (email) DO UPDATE SET status = 'active', name = COALESCE(NULLIF(EXCLUDED.name, ''), newsletter_subscribers.name)`,
        [cleanEmail, cleanName]
      );
    }

    // Fire-and-forget external sync & welcome email so signup stays snappy
    syncSubscriberToExternalProviders({ email: cleanEmail, name: cleanName, source, tags: cleanTags }).catch(() => {});
    sendWelcomeEmailIfEnabled({ email: cleanEmail, name: cleanName, unsubscribeToken: savedToken }).catch(() => {});

    res.status(201).json({ message: 'Subscribed! Welcome aboard.' });
  } catch (err) {
    console.error('Newsletter error:', err);
    res.status(500).json({ error: 'Subscription failed' });
  }
});

// 1-Click Unsubscribe endpoint
router.post('/newsletter/unsubscribe', async (req, res) => {
  try {
    const token = String(req.body?.token || req.query?.token || '').trim();
    if (!token) return res.status(400).json({ error: 'Missing unsubscribe token.' });
    if (token === 'test-preview') {
      return res.json({ ok: true, email: 'test@example.com', message: 'Test unsubscribe preview works cleanly.' });
    }
    const { rows } = await pool.query(
      `UPDATE newsletter_subscribers
       SET status = 'unsubscribed', unsubscribed_at = NOW()
       WHERE unsubscribe_token = $1
       RETURNING email`,
      [token]
    );
    if (!rows[0]) {
      return res.status(404).json({ error: 'Unsubscribe link is invalid or already expired.' });
    }
    res.json({ ok: true, email: rows[0].email, message: 'You have been unsubscribed cleanly.' });
  } catch (err) {
    console.error('Unsubscribe error:', err);
    res.status(500).json({ error: 'Could not process unsubscribe request.' });
  }
});

export default router;
