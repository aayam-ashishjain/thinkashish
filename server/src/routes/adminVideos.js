import { Router } from 'express';
import pool from '../db.js';
import { extractYouTubeId, fetchYouTubeChannelFeed } from '../utils/youtubeRss.js';

const router = Router();

router.get('/', async (_req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM videos ORDER BY is_featured DESC, published_at DESC');
    res.json({ videos: rows });
  } catch {
    res.status(500).json({ error: 'Failed to load videos' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { youtube_url, title, description, category, is_featured } = req.body || {};
    const ytId = extractYouTubeId(youtube_url);
    if (!ytId) return res.status(400).json({ error: 'Invalid YouTube URL or 11-character Video ID' });
    if (!title?.trim()) return res.status(400).json({ error: 'Video title is required' });

    const thumb = `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`;
    const { rows } = await pool.query(
      `INSERT INTO videos (youtube_id, title, description, thumbnail_url, category, is_featured, source)
       VALUES ($1, $2, $3, $4, $5, $6, 'manual')
       ON CONFLICT (youtube_id) DO UPDATE SET
         title = EXCLUDED.title,
         description = EXCLUDED.description,
         category = EXCLUDED.category,
         is_featured = EXCLUDED.is_featured
       RETURNING *`,
      [ytId, title.trim(), (description || '').trim(), thumb, (category || 'Featured').trim(), Boolean(is_featured)]
    );
    res.status(201).json({ video: rows[0] });
  } catch (err) {
    console.error('Add video error:', err);
    res.status(500).json({ error: 'Failed to save video' });
  }
});

router.post('/sync-rss', async (req, res) => {
  try {
    let channelId = req.body?.channelId?.trim();
    if (!channelId) {
      const cfg = await pool.query("SELECT value FROM site_config WHERE key = 'general'");
      channelId = cfg.rows[0]?.value?.youtubeChannelId?.trim();
    }
    if (!channelId) {
      return res.status(400).json({ error: 'Provide a YouTube Channel ID (starts with UC...) or save it in Settings.' });
    }

    const items = await fetchYouTubeChannelFeed(channelId);
    let synced = 0;
    for (const item of items) {
      await pool.query(
        `INSERT INTO videos (youtube_id, title, description, thumbnail_url, category, source, published_at)
         VALUES ($1, $2, $3, $4, 'YouTube Channel', 'rss', $5)
         ON CONFLICT (youtube_id) DO UPDATE SET
           title = EXCLUDED.title,
           description = EXCLUDED.description,
           thumbnail_url = EXCLUDED.thumbnail_url`,
        [item.youtube_id, item.title, item.description, item.thumbnail_url, item.published_at]
      );
      synced += 1;
    }

    res.json({ synced, totalFetched: items.length });
  } catch (err) {
    console.error('YouTube RSS sync error:', err);
    res.status(500).json({ error: err.message || 'RSS sync failed' });
  }
});

router.patch('/:id', async (req, res) => {
  try {
    const { category, is_featured, title } = req.body || {};
    const { rows } = await pool.query(
      `UPDATE videos
       SET category = COALESCE($1, category),
           is_featured = COALESCE($2, is_featured),
           title = COALESCE($3, title)
       WHERE id = $4
       RETURNING *`,
      [
        category !== undefined ? String(category).trim() : null,
        is_featured !== undefined ? Boolean(is_featured) : null,
        title !== undefined ? String(title).trim() : null,
        req.params.id,
      ]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Video not found' });
    res.json({ video: rows[0] });
  } catch (err) {
    console.error('Update video error:', err);
    res.status(500).json({ error: 'Failed to update video' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM videos WHERE id = $1', [req.params.id]);
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: 'Failed to delete video' });
  }
});

export default router;
