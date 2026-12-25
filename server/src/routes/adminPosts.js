import { Router } from 'express';
import pool from '../db.js';
import { cleanArticleHtml, estimateReadingTime, toSlug } from '../utils/slugify.js';
import { broadcastPostToSubscribers } from '../utils/mailer.js';

const router = Router();

router.get('/dashboard', async (_req, res) => {
  try {
    const [postsStats, leadsStats, commentsStats, subsStats, recentLeads] = await Promise.all([
      pool.query(`
        SELECT
          COUNT(*) FILTER (WHERE type = 'post')::int AS total_posts,
          COUNT(*) FILTER (WHERE type = 'post' AND status = 'published')::int AS published_posts,
          COUNT(*) FILTER (WHERE type = 'page')::int AS total_pages,
          COALESCE(SUM(views_count), 0)::int AS total_views,
          COALESCE(SUM(likes_count), 0)::int AS total_likes
        FROM posts
      `),
      pool.query(`
        SELECT
          COUNT(*)::int AS total_leads,
          COUNT(*) FILTER (WHERE status = 'new')::int AS new_leads
        FROM crm_leads
      `),
      pool.query(`
        SELECT COUNT(*) FILTER (WHERE status = 'pending')::int AS pending_comments
        FROM comments
      `),
      pool.query(`
        SELECT COUNT(*) FILTER (WHERE status = 'active')::int AS active_subscribers
        FROM newsletter_subscribers
      `),
      pool.query(`SELECT id, name, email, inquiry_type, status, created_at FROM crm_leads ORDER BY created_at DESC LIMIT 5`),
    ]);

    res.json({
      stats: {
        ...postsStats.rows[0],
        ...leadsStats.rows[0],
        ...commentsStats.rows[0],
        ...subsStats.rows[0],
      },
      recentLeads: recentLeads.rows,
    });
  } catch (err) {
    console.error('Dashboard error:', err);
    res.status(500).json({ error: 'Failed to load dashboard' });
  }
});

router.get('/', async (req, res) => {
  try {
    const { type, status, category } = req.query;
    const cond = [];
    const params = [];
    if (type) {
      params.push(type);
      cond.push(`type = $${params.length}`);
    }
    if (status) {
      params.push(status);
      cond.push(`status = $${params.length}`);
    }
    if (category) {
      params.push(category);
      cond.push(`category = $${params.length}`);
    }
    const where = cond.length ? `WHERE ${cond.join(' AND ')}` : '';
    const { rows } = await pool.query(
      `SELECT id, type, title, slug, excerpt, cover_image, category, tags, status,
              is_featured, show_ads, reading_time_mins, views_count, likes_count,
              published_at, updated_at
       FROM posts ${where}
       ORDER BY updated_at DESC`,
      params
    );
    res.json({ posts: rows });
  } catch (err) {
    console.error('Admin list posts error:', err);
    res.status(500).json({ error: 'Failed to fetch posts' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM posts WHERE id = $1', [req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'Not found' });
    res.json({ post: rows[0] });
  } catch {
    res.status(400).json({ error: 'Invalid post ID' });
  }
});

router.post('/', async (req, res) => {
  try {
    const body = req.body || {};
    if (!body.title?.trim()) return res.status(400).json({ error: 'Title is required' });

    const slug = toSlug(body.slug || body.title);
    const sanitized = cleanArticleHtml(body.content_html || '');
    const readingTime = estimateReadingTime(sanitized);
    const status = body.status === 'published' ? 'published' : 'draft';
    const publishedAt = status === 'published' ? (body.published_at || new Date().toISOString()) : null;
    const tags = Array.isArray(body.tags)
      ? body.tags.map((t) => String(t).trim()).filter(Boolean)
      : String(body.tags || '').split(',').map((t) => t.trim()).filter(Boolean);

    const { rows } = await pool.query(
      `INSERT INTO posts (
        type, title, slug, excerpt, content_html, cover_image, category, tags,
        status, is_featured, show_ads, seo_title, seo_description, canonical_url,
        og_image, reading_time_mins, published_at
      ) VALUES (
        $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17
      ) RETURNING *`,
      [
        body.type === 'page' ? 'page' : 'post',
        body.title.trim(),
        slug,
        (body.excerpt || '').trim(),
        sanitized,
        (body.cover_image || '').trim(),
        (body.category || 'General').trim(),
        tags,
        status,
        Boolean(body.is_featured),
        body.show_ads !== false,
        (body.seo_title || '').trim(),
        (body.seo_description || '').trim(),
        (body.canonical_url || '').trim(),
        (body.og_image || '').trim(),
        readingTime,
        publishedAt,
      ]
    );

    const post = rows[0];
    let broadcast = null;
    if (body.notify_subscribers && post.type === 'post' && post.status === 'published') {
      broadcast = await broadcastPostToSubscribers({
        post,
        segmentTag: body.notify_segment_tag || '',
        subjectOverride: body.notify_subject || '',
      });
    }

    res.status(201).json({ post, broadcast });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Slug already exists. Pick a unique URL slug.' });
    }
    console.error('Create post error:', err);
    res.status(500).json({ error: 'Failed to create post' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const body = req.body || {};
    const existing = await pool.query('SELECT * FROM posts WHERE id = $1', [req.params.id]);
    if (!existing.rows[0]) return res.status(404).json({ error: 'Not found' });

    const prev = existing.rows[0];
    const slug = toSlug(body.slug || body.title || prev.slug);
    const sanitized = cleanArticleHtml(body.content_html ?? prev.content_html);
    const readingTime = estimateReadingTime(sanitized);
    const status = body.status === 'published' ? 'published' : 'draft';
    const publishedAt =
      status === 'published' ? (prev.published_at || new Date().toISOString()) : prev.published_at;
    const tags = Array.isArray(body.tags)
      ? body.tags.map((t) => String(t).trim()).filter(Boolean)
      : typeof body.tags === 'string'
        ? body.tags.split(',').map((t) => t.trim()).filter(Boolean)
        : prev.tags;

    const { rows } = await pool.query(
      `UPDATE posts SET
        type = $1, title = $2, slug = $3, excerpt = $4, content_html = $5,
        cover_image = $6, category = $7, tags = $8, status = $9, is_featured = $10,
        show_ads = $11, seo_title = $12, seo_description = $13, canonical_url = $14,
        og_image = $15, reading_time_mins = $16, published_at = $17, updated_at = NOW()
       WHERE id = $18 RETURNING *`,
      [
        body.type === 'page' ? 'page' : 'post',
        (body.title ?? prev.title).trim(),
        slug,
        (body.excerpt ?? prev.excerpt).trim(),
        sanitized,
        (body.cover_image ?? prev.cover_image).trim(),
        (body.category ?? prev.category).trim(),
        tags,
        status,
        body.is_featured ?? prev.is_featured,
        body.show_ads ?? prev.show_ads,
        (body.seo_title ?? prev.seo_title).trim(),
        (body.seo_description ?? prev.seo_description).trim(),
        (body.canonical_url ?? prev.canonical_url).trim(),
        (body.og_image ?? prev.og_image).trim(),
        readingTime,
        publishedAt,
        req.params.id,
      ]
    );

    const post = rows[0];
    let broadcast = null;
    if (body.notify_subscribers && post.type === 'post' && post.status === 'published') {
      broadcast = await broadcastPostToSubscribers({
        post,
        segmentTag: body.notify_segment_tag || '',
        subjectOverride: body.notify_subject || '',
      });
    }

    res.json({ post, broadcast });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Slug already exists.' });
    }
    console.error('Update post error:', err);
    res.status(500).json({ error: 'Failed to update post' });
  }
});

// 1-Click Broadcast for any already-published blog post
router.post('/:id/broadcast', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM posts WHERE id = $1', [req.params.id]);
    const post = rows[0];
    if (!post) return res.status(404).json({ error: 'Post not found' });
    if (post.type !== 'post' || post.status !== 'published') {
      return res.status(400).json({ error: 'Only published blog articles can be emailed to subscribers.' });
    }

    const broadcast = await broadcastPostToSubscribers({
      post,
      segmentTag: req.body?.segment_tag || '',
      subjectOverride: req.body?.subject || '',
    });

    if (broadcast.skipped && broadcast.error) {
      return res.status(400).json({ error: broadcast.error, broadcast });
    }
    res.json({ broadcast });
  } catch (err) {
    console.error('Post broadcast error:', err);
    res.status(500).json({ error: err.message || 'Failed to broadcast article' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM posts WHERE id = $1', [req.params.id]);
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: 'Failed to delete post' });
  }
});

export default router;
