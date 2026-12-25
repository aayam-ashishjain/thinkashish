import { Router } from 'express';
import pool from '../db.js';
import { toSlug } from '../utils/slugify.js';

const router = Router();

async function syncHomepageCategoryFilters(client, oldName, newName) {
  const cfg = await client.query("SELECT value FROM site_config WHERE key = 'homepage'");
  const homepage = cfg.rows[0]?.value;
  if (!homepage || !Array.isArray(homepage.sections)) return;

  let changed = false;
  const sections = homepage.sections.map((sec) => {
    if (!['featured_posts', 'youtube_hub'].includes(sec?.type) || !Array.isArray(sec?.data?.categories)) return sec;
    const prevCats = sec.data.categories;
    if (!prevCats.includes(oldName)) return sec;

    changed = true;
    const nextCats = newName
      ? Array.from(new Set(prevCats.map((c) => (c === oldName ? newName : c))))
      : prevCats.filter((c) => c !== oldName);

    return {
      ...sec,
      data: {
        ...sec.data,
        categories: nextCats,
      },
    };
  });

  if (changed) {
    await client.query(
      "UPDATE site_config SET value = $1::jsonb, updated_at = NOW() WHERE key = 'homepage'",
      [JSON.stringify({ ...homepage, sections })]
    );
  }
}

router.get('/', async (_req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT
        c.id,
        c.name,
        c.slug,
        c.description,
        c.created_at,
        COALESCE(p.post_count, 0)::int AS post_count,
        COALESCE(v.video_count, 0)::int AS video_count
      FROM categories c
      LEFT JOIN (
        SELECT category, COUNT(*) AS post_count FROM posts GROUP BY category
      ) p ON p.category = c.name
      LEFT JOIN (
        SELECT category, COUNT(*) AS video_count FROM videos GROUP BY category
      ) v ON v.category = c.name
      ORDER BY c.name ASC
    `);
    res.json({ categories: rows });
  } catch (err) {
    console.error('Admin list categories error:', err);
    res.status(500).json({ error: 'Failed to load categories. Run server/db/migration_v2.sql on Neon DB.' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { name, slug, description = '' } = req.body || {};
    if (!name?.trim()) {
      return res.status(400).json({ error: 'Category name is required.' });
    }
    const cleanName = name.trim();
    const cleanSlug = toSlug(slug || cleanName);

    const { rows } = await pool.query(
      `INSERT INTO categories (name, slug, description)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [cleanName, cleanSlug, String(description).trim()]
    );
    res.status(201).json({ category: rows[0] });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'A category with that name or slug already exists.' });
    }
    console.error('Create category error:', err);
    res.status(500).json({ error: 'Failed to create category' });
  }
});

router.put('/:id', async (req, res) => {
  const client = await pool.connect();
  try {
    const { name, slug, description } = req.body || {};
    if (!name?.trim()) {
      return res.status(400).json({ error: 'Category name is required.' });
    }

    await client.query('BEGIN');
    const existing = await client.query('SELECT * FROM categories WHERE id = $1', [req.params.id]);
    if (!existing.rows[0]) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Category not found' });
    }

    const oldName = existing.rows[0].name;
    const newName = name.trim();
    const newSlug = toSlug(slug || newName);
    const newDesc = description !== undefined ? String(description).trim() : existing.rows[0].description;

    const { rows } = await client.query(
      `UPDATE categories SET name = $1, slug = $2, description = $3 WHERE id = $4 RETURNING *`,
      [newName, newSlug, newDesc, req.params.id]
    );

    if (oldName !== newName) {
      await client.query('UPDATE posts SET category = $1 WHERE category = $2', [newName, oldName]);
      await client.query('UPDATE videos SET category = $1 WHERE category = $2', [newName, oldName]);
      await syncHomepageCategoryFilters(client, oldName, newName);
    }

    await client.query('COMMIT');
    res.json({ category: rows[0] });
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Category name or slug already exists.' });
    }
    console.error('Update category error:', err);
    res.status(500).json({ error: 'Failed to update category' });
  } finally {
    client.release();
  }
});

router.delete('/:id', async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const existing = await client.query('SELECT * FROM categories WHERE id = $1', [req.params.id]);
    if (!existing.rows[0]) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Category not found' });
    }
    if (existing.rows[0].name.toLowerCase() === 'general') {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'The default "General" category cannot be deleted.' });
    }

    const oldName = existing.rows[0].name;
    await client.query("UPDATE posts SET category = 'General' WHERE category = $1", [oldName]);
    await client.query("UPDATE videos SET category = 'General' WHERE category = $1", [oldName]);
    await syncHomepageCategoryFilters(client, oldName, null);
    await client.query('DELETE FROM categories WHERE id = $1', [req.params.id]);

    await client.query('COMMIT');
    res.json({ ok: true });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Delete category error:', err);
    res.status(500).json({ error: 'Failed to delete category' });
  } finally {
    client.release();
  }
});

export default router;
