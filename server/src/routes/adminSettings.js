import { Router } from 'express';
import pool from '../db.js';

const router = Router();
const ALLOWED_KEYS = new Set(['general', 'theme', 'adsense', 'menus', 'homepage', 'resume', 'integrations']);

router.get('/', async (_req, res) => {
  try {
    const { rows } = await pool.query('SELECT key, value FROM site_config');
    const config = {};
    for (const row of rows) config[row.key] = row.value;
    res.json({ config });
  } catch {
    res.status(500).json({ error: 'Failed to load config' });
  }
});

router.put('/:key', async (req, res) => {
  try {
    const { key } = req.params;
    if (!ALLOWED_KEYS.has(key)) {
      return res.status(400).json({ error: 'Invalid configuration key' });
    }
    const { value } = req.body || {};
    if (!value || typeof value !== 'object') {
      return res.status(400).json({ error: 'Expected JSON object in value' });
    }

    const { rows } = await pool.query(
      `INSERT INTO site_config (key, value, updated_at)
       VALUES ($1, $2::jsonb, NOW())
       ON CONFLICT (key) DO UPDATE SET value = $2::jsonb, updated_at = NOW()
       RETURNING key, value`,
      [key, JSON.stringify(value)]
    );
    res.json({ key: rows[0].key, value: rows[0].value });
  } catch (err) {
    console.error('Save settings error:', err);
    res.status(500).json({ error: 'Failed to save configuration' });
  }
});

export default router;
