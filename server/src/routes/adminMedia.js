import { Router } from 'express';
import { v2 as cloudinary } from 'cloudinary';
import pool from '../db.js';

const router = Router();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

router.get('/', async (_req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM media_assets ORDER BY created_at DESC LIMIT 100');
    res.json({ assets: rows });
  } catch {
    res.status(500).json({ error: 'Failed to load media library' });
  }
});

// Generate signed params for direct browser -> Cloudinary upload
router.post('/signature', (req, res) => {
  if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
    return res.status(500).json({ error: 'Cloudinary env vars are not configured on Render.' });
  }
  const timestamp = Math.round(Date.now() / 1000);
  const folder = req.body?.folder || 'thinkpress';
  const signature = cloudinary.utils.api_sign_request(
    { timestamp, folder },
    process.env.CLOUDINARY_API_SECRET
  );
  res.json({
    timestamp,
    folder,
    signature,
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
  });
});

// Save uploaded Cloudinary asset metadata in Neon Postgres
router.post('/', async (req, res) => {
  try {
    const { public_id, secure_url, format, width, height, bytes, alt_text } = req.body || {};
    if (!public_id || !secure_url) {
      return res.status(400).json({ error: 'public_id and secure_url are required' });
    }
    const { rows } = await pool.query(
      `INSERT INTO media_assets (public_id, secure_url, format, width, height, bytes, alt_text)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (public_id) DO UPDATE SET secure_url = EXCLUDED.secure_url, alt_text = EXCLUDED.alt_text
       RETURNING *`,
      [public_id, secure_url, format || '', width || 0, height || 0, bytes || 0, alt_text || '']
    );
    res.status(201).json({ asset: rows[0] });
  } catch (err) {
    console.error('Save media error:', err);
    res.status(500).json({ error: 'Failed to record media asset' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { rows } = await pool.query('DELETE FROM media_assets WHERE id = $1 RETURNING public_id', [req.params.id]);
    if (rows[0]?.public_id && process.env.CLOUDINARY_API_SECRET) {
      cloudinary.uploader.destroy(rows[0].public_id).catch(() => {});
    }
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: 'Failed to delete asset' });
  }
});

export default router;
